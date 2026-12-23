use super::database_cells::shown_option;
use folio_store::{DatabaseField, DatabaseSnapshot, DatabaseViewInfo};
use serde_json::Value;

fn field_line(field: &DatabaseField) -> String {
    let options: Vec<String> = field.options.iter().map(|option| shown_option(&option.name)).collect();
    if options.is_empty() {
        return format!("- {} ({})", field.name, field.kind);
    }
    format!("- {} ({}: {})", field.name, field.kind, options.join(", "))
}

fn ref_label(fields: &[DatabaseField], reference: &str) -> Option<String> {
    match reference {
        "status" => Some("Status".to_string()),
        "date" => Some("Date".to_string()),
        "edited" => Some("Edited".to_string()),
        _ => fields.iter().find(|field| format!("f:{}", field.id) == reference).map(|field| field.name.clone()),
    }
}

fn view_line(fields: &[DatabaseField], view: &DatabaseViewInfo) -> String {
    let config: Value = serde_json::from_str(&view.config).unwrap_or_default();
    let (key, words) = if view.kind == "calendar" { ("dateField", "dated by") } else { ("group", "grouped by") };
    let extra = config[key].as_str().and_then(|reference| ref_label(fields, reference));
    let extra = extra.map(|label| format!(", {words} {label}")).unwrap_or_default();
    format!("- {} ({}{extra})", view.name, view.kind)
}

pub fn structure(snapshot: &DatabaseSnapshot) -> String {
    let fields: Vec<String> = snapshot.fields.iter().map(field_line).collect();
    let views: Vec<String> = snapshot.views.iter().map(|view| view_line(&snapshot.fields, view)).collect();
    let fields = if fields.is_empty() { "- none".to_string() } else { fields.join("\n") };
    format!(
        "Fields:\n{fields}\nBuilt-in columns: Status (todo, doing, done), Date (YYYY-MM-DD), Tags (list), Link (http or https)\nViews:\n{}",
        views.join("\n")
    )
}
