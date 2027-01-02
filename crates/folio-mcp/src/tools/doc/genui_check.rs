use serde_json::Value;

const MAX_LISTED: usize = 5;
const MAX_SOURCE_LENGTH: usize = 65_536;
const CHART_TYPES: [&str; 4] = ["bars", "line", "area", "pie"];
const TEXT_TYPES: [&str; 2] = ["metrics", "details"];

/// The rules are those of src/features/genui/parse-widget.ts: change both together.
pub fn note(before: &str, after: &str) -> String {
    let old = widgets_of(before);
    widgets_of(after)
        .iter()
        .filter(|source| !old.contains(source))
        .filter_map(|source| problem(source))
        .take(MAX_LISTED)
        .map(|problem| format!("\nCheck: a genui block shows as plain code: {problem}"))
        .collect()
}

fn widgets_of(content: &str) -> Vec<String> {
    let mut found = Vec::new();
    if content.contains("genui") && let Ok(doc) = super::parse(content) {
        collect(&doc, &mut found);
    }
    found
}

fn collect(node: &Value, found: &mut Vec<String>) {
    let children = node["content"].as_array().into_iter().flatten();
    if node["type"] == "codeBlock" && node["attrs"]["language"] == "genui" {
        found.push(children.filter_map(|child| child["text"].as_str()).collect());
    } else {
        children.for_each(|child| collect(child, found));
    }
}

fn problem(source: &str) -> Option<String> {
    if length(source) > MAX_SOURCE_LENGTH {
        return Some("it is longer than 65,536 characters.".to_string());
    }
    let widget: Value = match serde_json::from_str(source) {
        Ok(widget) => widget,
        Err(error) => return Some(format!("its JSON is not valid ({error}).")),
    };
    let checked = if widget["type"] == "dashboard" { check_dashboard(&widget) } else { check_panel(&widget) };
    checked.err()
}

fn check_dashboard(widget: &Value) -> Result<(), String> {
    check_base(widget, &["widgets"])?;
    let panels = list(&widget["widgets"], "widgets", 1, 12)?;
    panels.iter().enumerate().try_for_each(|(index, panel)| check_panel(panel).map_err(|problem| format!("widget {}: {problem}", index + 1)))
}

fn check_panel(panel: &Value) -> Result<(), String> {
    let kind = panel["type"].as_str().unwrap_or_default();
    if kind == "table" {
        return check_table(panel);
    }
    let is_text = TEXT_TYPES.contains(&kind);
    if !is_text && kind != "comparison" && !CHART_TYPES.contains(&kind) {
        return Err("type must be bars, line, area, pie, comparison, metrics, details, table or dashboard (a dashboard holds no dashboard).".to_string());
    }
    check_base(panel, &["items"])?;
    let fields: &[&str] = if kind == "comparison" { &["label", "value", "previous"] } else { &["label", "value"] };
    for (index, item) in list(&panel["items"], "items", 1, 100)?.iter().enumerate() {
        let values_fit = if is_text { is_cell(&item["value"]) } else { fields[1..].iter().all(|field| is_amount(&item[*field])) };
        if !has_only(item, fields) || !is_short_text(&item["label"], 200) || !values_fit {
            let wanted = if is_text { "text or a number" } else { "numbers of 0 or more, without quotes" };
            return Err(format!("item {} needs exactly {} ({wanted}).", index + 1, fields.join(", ")));
        }
    }
    Ok(())
}

fn check_table(panel: &Value) -> Result<(), String> {
    check_base(panel, &["columns", "rows"])?;
    let columns = list(&panel["columns"], "columns", 1, 12)?;
    if !columns.iter().all(|name| is_short_text(name, 100)) {
        return Err("every column needs a name of at most 100 characters.".to_string());
    }
    for (index, row) in list(&panel["rows"], "rows", 0, 1000)?.iter().enumerate() {
        if !row.as_array().is_some_and(|cells| cells.len() == columns.len() && cells.iter().all(is_cell)) {
            return Err(format!("row {} needs {} cells of text or numbers, none empty.", index + 1, columns.len()));
        }
    }
    Ok(())
}

fn check_base(widget: &Value, own_fields: &[&str]) -> Result<(), String> {
    let fields = [&["version", "type", "title"], own_fields].concat();
    if !has_only(widget, &fields) {
        return Err(format!("it needs exactly these fields: {}.", fields.join(", ")));
    }
    if widget["version"].as_f64() != Some(1.0) {
        return Err("version must be 1.".to_string());
    }
    if !is_short_text(&widget["title"], 200) {
        return Err("title must be text of at most 200 characters.".to_string());
    }
    Ok(())
}

fn list<'a>(value: &'a Value, name: &str, least: usize, most: usize) -> Result<&'a Vec<Value>, String> {
    value
        .as_array()
        .filter(|all| (least..=most).contains(&all.len()))
        .ok_or_else(|| format!("{name} must be a list of {least} to {most}."))
}

fn has_only(value: &Value, fields: &[&str]) -> bool {
    value.as_object().is_some_and(|object| object.len() == fields.len() && fields.iter().all(|field| object.contains_key(*field)))
}

fn is_cell(value: &Value) -> bool {
    value.is_number() || is_short_text(value, 2000)
}

fn is_amount(value: &Value) -> bool {
    value.as_f64().is_some_and(|number| number >= 0.0)
}

fn is_short_text(value: &Value, limit: usize) -> bool {
    value.as_str().is_some_and(|text| !text.trim().is_empty() && length(text) <= limit)
}

fn length(text: &str) -> usize {
    text.encode_utf16().count()
}
