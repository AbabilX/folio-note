use super::{Context, args};
use folio_store::{PageProperties, PropertiesChange};
use serde_json::Value;

const TEXT_FIELDS: [&str; 3] = ["status", "date", "url"];

pub fn shown_tag(tag: &str) -> String {
    if tag.contains(['·', '"']) { Value::from(tag).to_string() } else { tag.to_string() }
}

fn described(properties: &PageProperties) -> Option<String> {
    let mut parts = Vec::new();
    if !properties.tags.is_empty() {
        parts.push(format!("tags: {}", properties.tags.iter().map(|tag| shown_tag(tag)).collect::<Vec<_>>().join(", ")));
    }
    if !properties.status.is_empty() {
        parts.push(format!("status: {}", properties.status));
    }
    if let Some(date) = &properties.date {
        parts.push(format!("date: {date}"));
    }
    if let Some(url) = &properties.url {
        parts.push(format!("url: {url}"));
    }
    (!parts.is_empty()).then(|| parts.join(" · "))
}

pub fn properties_line(context: &Context, page_id: i64) -> Result<String, String> {
    let properties = context.store.page_properties(page_id)?;
    Ok(described(&properties).map(|text| format!("\nproperties: {text}")).unwrap_or_default())
}

fn check_tags(value: &Value) -> Result<(), String> {
    let is_list = value.as_array().is_some_and(|tags| tags.iter().all(Value::is_string));
    if value.is_null() || is_list {
        return Ok(());
    }
    Err("tags must be a list of strings".to_string())
}

fn read_change(arguments: &Value) -> Result<PropertiesChange, String> {
    let given = |key: &str| arguments.get(key).is_some();
    if !given("tags") && !TEXT_FIELDS.into_iter().any(given) {
        return Err("give at least one of tags, status, date or url".to_string());
    }
    check_tags(&arguments["tags"])?;
    for key in TEXT_FIELDS {
        args::optional_text(arguments, key)?;
    }
    serde_json::from_value(arguments.clone()).map_err(|_| "the properties could not be read".to_string())
}

fn snapshot(properties: &PageProperties) -> String {
    serde_json::to_string(properties).unwrap_or_default()
}

pub fn set_properties(context: &Context, arguments: &Value) -> Result<String, String> {
    let page_id = args::id(arguments, "page_id")?;
    let change = read_change(arguments)?;
    let (before, after) = context.store.change_page_properties(page_id, &change)?;
    let title = context.store.get_node(page_id)?.title;
    let now = described(&after).map_or_else(|| "no properties".to_string(), |text| format!("properties: {text}"));
    if after == before {
        return Ok(format!("No change: page {page_id} \"{title}\" already has {now}"));
    }
    context.store.record_agent_change(page_id, "set_properties", &snapshot(&before), &snapshot(&after))?;
    Ok(format!("Updated page {page_id} \"{title}\". It now has {now}"))
}
