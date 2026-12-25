use super::column::{Column, Kind, column};
use super::filter::{only_keys, text_in};
use super::super::database_names::shaped;
use super::operand::{date_of, number_of};
use folio_store::{DatabaseField, DatabaseRow};
use serde_json::Value;
use std::cmp::Ordering;

pub struct Sort<'a> {
    column: Column<'a>,
    descending: bool,
}

#[derive(PartialEq, PartialOrd)]
enum Key {
    Number(f64),
    Day(i64),
    Text(String),
}

impl Sort<'_> {
    fn key(&self, row: &DatabaseRow) -> Option<Key> {
        let values = self.column.values(row);
        let first = values.first()?;
        match self.column.kind() {
            Kind::Number => number_of(first).map(Key::Number),
            Kind::Date => date_of(first).map(|date| Key::Day(date.to_epoch_days().into())),
            _ => Some(Key::Text(shaped(&values.join(", ")))),
        }
    }

    pub fn apply(&self, rows: &mut Vec<&DatabaseRow>) {
        let mut keyed: Vec<(Option<Key>, &DatabaseRow)> = rows.iter().map(|row| (self.key(row), *row)).collect();
        keyed.sort_by(|(left, _), (right, _)| match (left, right) {
            (Some(left), Some(right)) => {
                let order = left.partial_cmp(right).unwrap_or(Ordering::Equal);
                if self.descending { order.reverse() } else { order }
            }
            (left, right) => right.is_some().cmp(&left.is_some()),
        });
        *rows = keyed.into_iter().map(|(_, row)| row).collect();
    }
}

pub fn sort_of<'a>(fields: &'a [DatabaseField], value: &Value) -> Result<Option<Sort<'a>>, String> {
    if value.is_null() {
        return Ok(None);
    }
    let object = value.as_object().ok_or("sort must be {field, descending}")?;
    only_keys(object, &["field", "descending"], "sort")?;
    let column = column(fields, text_in(object, "field", "sort")?)?;
    let descending = match object.get("descending") {
        None | Some(Value::Null) => false,
        Some(Value::Bool(flag)) => *flag,
        Some(_) => return Err("descending must be true or false".to_string()),
    };
    Ok(Some(Sort { column, descending }))
}
