use super::super::database_cells::built_in_value;
use super::column::{Column, column};
use folio_store::{DatabaseField, DatabaseRow, DatabaseSnapshot};
use serde_json::Value;

const SHOWN_BUILT_INS: [(&str, &str); 4] = [("status", "Status"), ("date", "Date"), ("tags", "Tags"), ("url", "Link")];

pub struct Shown<'a> {
    pub fields: Vec<&'a DatabaseField>,
    pub built_ins: Vec<(&'static str, &'static str)>,
}

fn used_built_ins(rows: &[DatabaseRow]) -> Vec<(&'static str, &'static str)> {
    let used = |key: &str| rows.iter().any(|row| !built_in_value(&row.properties, key).is_empty());
    SHOWN_BUILT_INS.into_iter().filter(|(key, _)| used(key)).collect()
}

fn named<'a>(fields: &'a [DatabaseField], names: &[Value]) -> Result<Shown<'a>, String> {
    let mut shown = Shown { fields: Vec::new(), built_ins: Vec::new() };
    for name in names {
        let name = name.as_str().ok_or("columns must be a list of field names")?;
        match column(fields, name)? {
            Column::Title => {}
            Column::Custom(field) if !shown.fields.iter().any(|other| other.id == field.id) => shown.fields.push(field),
            Column::BuiltIn(key, label) if !shown.built_ins.iter().any(|(other, _)| *other == key) => {
                shown.built_ins.push((key, label));
            }
            _ => {}
        }
    }
    Ok(shown)
}

pub fn shown_columns<'a>(snapshot: &'a DatabaseSnapshot, columns: &Value) -> Result<Shown<'a>, String> {
    match columns {
        Value::Null => Ok(Shown { fields: snapshot.fields.iter().collect(), built_ins: used_built_ins(&snapshot.rows) }),
        Value::Array(names) => named(&snapshot.fields, names),
        _ => Err("columns must be a list of field names".to_string()),
    }
}
