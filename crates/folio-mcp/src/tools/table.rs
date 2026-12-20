use super::target::{Body, Target};
use super::{Context, args, doc};
use serde_json::{Value, json};

fn table_pointers(node: &Value, pointer: String, found: &mut Vec<String>) {
    if node["type"] == "table" {
        found.push(pointer.clone());
    }
    if let Some(children) = node["content"].as_array() {
        for (index, child) in children.iter().enumerate() {
            table_pointers(child, format!("{pointer}/content/{index}"), found);
        }
    }
}

pub(super) fn position(arguments: &Value, key: &str, count: usize, what: &str) -> Result<usize, String> {
    let number = args::id(arguments, key)?;
    if number < 1 || number as usize > count {
        let (verb, noun) = if count == 1 { ("is", what.to_string()) } else { ("are", format!("{what}s")) };
        return Err(format!("{key} {number} is out of range: there {verb} {count} {noun} (counting from 1)"));
    }
    Ok(number as usize - 1)
}

pub(super) fn cell_content(context: &Context, text: &str) -> Value {
    let parsed = doc::from_markdown(context, text);
    let inline = &parsed["content"][0]["content"];
    if text.trim().is_empty() {
        return json!([{ "type": "paragraph" }]);
    }
    match inline {
        Value::Array(_) => json!([{ "type": "paragraph", "content": inline }]),
        _ => json!([{ "type": "paragraph", "content": [{ "type": "text", "text": text }] }]),
    }
}

pub struct OpenTable {
    pub target: Target,
    pub doc: Value,
    pub pointer: String,
}

pub fn open_table(context: &Context, arguments: &Value, tool: &str) -> Result<OpenTable, String> {
    let target = Target::page(context, args::id(arguments, "page_id")?)?;
    let Body::Page { content } = &target.body else {
        return Err(format!("{tool} works on pages"));
    };
    let parsed = doc::parse(content)?;
    let mut tables = Vec::new();
    table_pointers(&parsed, String::new(), &mut tables);
    let pointer = tables[position(arguments, "table_index", tables.len(), "table")?].clone();
    Ok(OpenTable { target, doc: parsed, pointer })
}

pub fn edit_table_cell(context: &Context, arguments: &Value) -> Result<String, String> {
    let text = args::text(arguments, "text")?;
    if text.contains('\n') {
        return Err("text must be one line; a table cell cannot hold line breaks".to_string());
    }
    let OpenTable { target, mut doc, pointer } = open_table(context, arguments, "edit_table_cell")?;
    let rows = doc.pointer(&pointer).and_then(|table| table["content"].as_array()).map(Vec::len).unwrap_or(0);
    let row = position(arguments, "row", rows, "row")?;
    let row_pointer = format!("{pointer}/content/{row}");
    let cells = doc.pointer(&row_pointer).and_then(|row| row["content"].as_array()).map(Vec::len).unwrap_or(0);
    let column = position(arguments, "column", cells, "column")?;
    target.check_revision(arguments, 1, target.line_count().max(1))?;
    let new_content = cell_content(context, text);
    if let Some(cell) = doc.pointer_mut(&format!("{row_pointer}/content/{column}")) {
        cell["content"] = new_content;
    }
    target.save_doc(context, &doc, "edit_table_cell")
}
