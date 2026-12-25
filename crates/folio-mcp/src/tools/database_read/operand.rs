use super::column::Kind;
use super::filter::Op;
use super::super::database_names::shaped;
use chrono::NaiveDate;
use serde_json::Value;
use std::cmp::Ordering;

const MAX_VALUE_CHARS: usize = 2000;

pub enum Operand {
    Nothing,
    Text(String),
    Number(f64),
    Date(NaiveDate),
    Flag(bool),
}

pub fn number_of(text: &str) -> Option<f64> {
    text.trim().parse::<f64>().ok().filter(|number| number.is_finite())
}

pub fn date_of(text: &str) -> Option<NaiveDate> {
    let exact = text.len() == "YYYY-MM-DD".len();
    exact.then(|| NaiveDate::parse_from_str(text, "%Y-%m-%d").ok()).flatten()
}

fn text_of(value: &Value) -> Result<String, String> {
    let text = value.as_str().ok_or("give value as a string")?;
    if text.chars().count() > MAX_VALUE_CHARS {
        return Err(format!("value can be {MAX_VALUE_CHARS} characters at most"));
    }
    Ok(text.to_string())
}

fn number(value: &Value) -> Result<Operand, String> {
    let found = value.as_f64().or_else(|| value.as_str().and_then(number_of));
    found.map(Operand::Number).ok_or_else(|| "give value as a number".to_string())
}

fn date(value: &Value) -> Result<Operand, String> {
    let found = value.as_str().and_then(date_of);
    found.map(Operand::Date).ok_or_else(|| "give value as a date YYYY-MM-DD".to_string())
}

fn flag(value: &Value) -> Result<Operand, String> {
    let found = value.as_bool().or_else(|| value.as_str().and_then(|text| text.parse().ok()));
    found.map(Operand::Flag).ok_or_else(|| "give value as true or false".to_string())
}

fn option(value: &Value, options: &[String], op: Op) -> Result<Operand, String> {
    let text = text_of(value)?;
    let known = options.iter().any(|option| shaped(option) == shaped(&text));
    if !known && op != Op::Contains {
        return Err(format!("there is no option \"{text}\"; options: {}", options.join(", ")));
    }
    Ok(Operand::Text(text))
}

pub fn operand(kind: &Kind, op: Op, value: Option<&Value>) -> Result<Operand, String> {
    let value = value.filter(|value| !value.is_null());
    if matches!(op, Op::Empty | Op::NotEmpty) {
        return value.map_or(Ok(Operand::Nothing), |_| Err("empty and not_empty take no value".to_string()));
    }
    let value = value.ok_or("this op needs a value")?;
    match kind {
        Kind::Number => number(value),
        Kind::Date => date(value),
        Kind::Checkbox => flag(value),
        Kind::Choice(options) | Kind::List(Some(options)) => option(value, options, op),
        Kind::Text | Kind::List(None) => text_of(value).map(Operand::Text),
    }
}

fn ordered(op: Op, order: Ordering) -> bool {
    match op {
        Op::Gt => order.is_gt(),
        Op::Gte => order.is_ge(),
        Op::Lt => order.is_lt(),
        Op::Lte => order.is_le(),
        _ => order.is_eq(),
    }
}

impl Operand {
    fn matches(&self, op: Op, stored: &str) -> bool {
        match self {
            Operand::Nothing => true,
            Operand::Text(text) if op == Op::Contains => shaped(stored).contains(&shaped(text)),
            Operand::Text(text) => shaped(stored) == shaped(text),
            Operand::Number(wanted) => number_of(stored).and_then(|found| found.partial_cmp(wanted)).is_some_and(|order| ordered(op, order)),
            Operand::Date(wanted) => date_of(stored).is_some_and(|found| ordered(op, found.cmp(wanted))),
            Operand::Flag(wanted) => *wanted,
        }
    }

    pub fn holds(&self, op: Op, values: &[String]) -> bool {
        if let Operand::Flag(wanted) = self {
            let is_wanted = values.is_empty() != *wanted;
            return is_wanted == (op == Op::Is);
        }
        match op {
            Op::Empty => values.is_empty(),
            Op::NotEmpty => !values.is_empty(),
            Op::IsNot => !values.iter().any(|value| self.matches(Op::Is, value)),
            _ => values.iter().any(|value| self.matches(op, value)),
        }
    }
}
