use super::column::{Column, Kind, column};
use super::super::database_names::{named_error, shaped};
use super::operand::{Operand, operand};
use folio_store::{DatabaseField, DatabaseRow};
use serde_json::{Map, Value};

const MAX_CONDITIONS: usize = 50;
const KEYS: [&str; 3] = ["field", "op", "value"];

#[derive(Debug, Clone, Copy, PartialEq)]
pub enum Op {
    Is,
    IsNot,
    Contains,
    Gt,
    Gte,
    Lt,
    Lte,
    Empty,
    NotEmpty,
}

const OPS: [(&str, Op); 9] = [
    ("is", Op::Is),
    ("is_not", Op::IsNot),
    ("contains", Op::Contains),
    ("gt", Op::Gt),
    ("gte", Op::Gte),
    ("lt", Op::Lt),
    ("lte", Op::Lte),
    ("empty", Op::Empty),
    ("not_empty", Op::NotEmpty),
];

fn ops_for(kind: &Kind) -> &'static [Op] {
    use Op::{Contains, Empty, Gt, Gte, Is, IsNot, Lt, Lte, NotEmpty};
    match kind {
        Kind::Number | Kind::Date => &[Is, IsNot, Gt, Gte, Lt, Lte, Empty, NotEmpty],
        Kind::Checkbox => &[Is, IsNot, Empty, NotEmpty],
        Kind::Text | Kind::Choice(_) | Kind::List(_) => &[Is, IsNot, Contains, Empty, NotEmpty],
    }
}

fn op_name(wanted: Op) -> &'static str {
    OPS.iter().find(|(_, op)| *op == wanted).map_or("", |(name, _)| name)
}

pub struct Condition<'a> {
    column: Column<'a>,
    op: Op,
    operand: Operand,
}

impl Condition<'_> {
    pub fn holds(&self, row: &DatabaseRow) -> bool {
        self.operand.holds(self.op, &self.column.values(row))
    }
}

pub fn only_keys(object: &Map<String, Value>, keys: &[&str], what: &str) -> Result<(), String> {
    match object.keys().find(|key| !keys.contains(&key.as_str())) {
        Some(key) => Err(format!("{what} does not take \"{key}\"; it takes {}", keys.join(", "))),
        None => Ok(()),
    }
}

pub fn text_in<'a>(object: &'a Map<String, Value>, key: &str, what: &str) -> Result<&'a str, String> {
    object.get(key).and_then(Value::as_str).ok_or_else(|| format!("{what} needs \"{key}\" as a string"))
}

fn op_of(name: &str, kind: &Kind) -> Result<Op, String> {
    let allowed = ops_for(kind);
    let found = OPS.iter().find(|(known, op)| *known == shaped(name) && allowed.contains(op)).map(|(_, op)| *op);
    let valid: Vec<&str> = allowed.iter().map(|op| op_name(*op)).collect();
    found.ok_or_else(|| format!("op \"{name}\" does not work here; use one of {}", valid.join(", ")))
}

fn condition<'a>(fields: &'a [DatabaseField], value: &Value) -> Result<Condition<'a>, String> {
    let object = value.as_object().ok_or("each where item is {field, op, value}")?;
    only_keys(object, &KEYS, "a where item")?;
    let name = text_in(object, "field", "a where item")?;
    let column = column(fields, name)?;
    let kind = column.kind();
    let op = op_of(text_in(object, "op", "a where item")?, &kind).map_err(|error| named_error(name, error))?;
    let operand = operand(&kind, op, object.get("value")).map_err(|error| named_error(name, error))?;
    Ok(Condition { column, op, operand })
}

pub fn conditions<'a>(fields: &'a [DatabaseField], value: &Value) -> Result<Option<Vec<Condition<'a>>>, String> {
    let list = match value {
        Value::Null => return Ok(None),
        Value::Array(list) => list,
        _ => return Err("where must be a list of {field, op, value}".to_string()),
    };
    if list.len() > MAX_CONDITIONS {
        return Err(format!("where takes at most {MAX_CONDITIONS} conditions"));
    }
    list.iter().map(|item| condition(fields, item)).collect::<Result<Vec<_>, _>>().map(Some)
}
