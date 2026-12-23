use super::properties::shown_tag;
use serde_json::Value;
use folio_store::{DatabaseField, PageProperties};

pub fn cell(text: &str) -> String {
    text.replace('\\', "\\\\").replace('|', "\\|").replace('\r', "").replace('\n', "\\n")
}

pub fn table_row(cells: &[String]) -> String {
    format!("| {} |", cells.join(" | "))
}

pub fn shown_option(name: &str) -> String {
    if name.contains([',', '"']) { Value::from(name).to_string() } else { name.to_string() }
}

fn option_name(field: &DatabaseField, id: &str) -> Option<String> {
    let option = field.options.iter().find(|option| option.id.to_string() == id)?;
    Some(shown_option(&option.name))
}

pub fn field_value(field: &DatabaseField, stored: Option<&String>) -> String {
    let Some(stored) = stored else {
        return String::new();
    };
    match field.kind.as_str() {
        "select" => option_name(field, stored).unwrap_or_default(),
        "multi_select" => {
            let ids: Vec<i64> = serde_json::from_str(stored).unwrap_or_default();
            let names = ids.iter().filter_map(|id| option_name(field, &id.to_string()));
            names.collect::<Vec<_>>().join(", ")
        }
        "checkbox" => "yes".to_string(),
        _ => stored.clone(),
    }
}

pub fn built_in_value(properties: &PageProperties, key: &str) -> String {
    match key {
        "status" => properties.status.clone(),
        "date" => properties.date.clone().unwrap_or_default(),
        "tags" => properties.tags.iter().map(|tag| shown_tag(tag)).collect::<Vec<_>>().join(", "),
        _ => properties.url.clone().unwrap_or_default(),
    }
}
