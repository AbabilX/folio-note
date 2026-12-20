use super::table::{OpenTable, cell_content, open_table, position};
use super::table_shape::{MAX_COLUMNS, MAX_ROWS, column_count, has_merged_cells, insert_column, insert_row, remove_column, remove_row, row_count};
use super::{Context, args};
use serde_json::Value;

const MAX_CELLS_GIVEN: usize = 100;

fn cell_texts<'a>(arguments: &'a Value, key: &str) -> Result<Vec<&'a str>, String> {
    let items = match &arguments[key] {
        Value::Null => return Ok(Vec::new()),
        Value::Array(items) if items.len() <= MAX_CELLS_GIVEN => items,
        Value::Array(_) => return Err(format!("{key} can hold at most {MAX_CELLS_GIVEN} cells")),
        _ => return Err(format!("{key} must be a list of strings, one per cell")),
    };
    items
        .iter()
        .map(|item| match item.as_str() {
            Some(text) if !text.contains('\n') => Ok(text),
            Some(_) => Err(format!("{key}: a table cell cannot hold line breaks")),
            None => Err(format!("{key} must be a list of strings, one per cell")),
        })
        .collect()
}

fn contents(context: &Context, texts: &[&str], first: Option<&str>, length: usize, what: &str) -> Result<Vec<Value>, String> {
    let offset = usize::from(first.is_some());
    if texts.len() + offset > length {
        return Err(format!("{} cells given, but the table has {length} {what}", texts.len() + offset));
    }
    let mut all: Vec<&str> = first.into_iter().collect();
    all.extend(texts);
    all.resize(length, "");
    Ok(all.into_iter().map(|text| cell_content(context, text)).collect())
}

fn guard_structure(table: &Value) -> Result<(), String> {
    if has_merged_cells(table) {
        return Err("this table has merged cells; change its rows and columns in Folio Note".to_string());
    }
    Ok(())
}

fn finish(context: &Context, mut open: OpenTable, arguments: &Value, tool: &str, change: impl FnOnce(&mut Value)) -> Result<String, String> {
    open.target.check_revision(arguments, 1, open.target.line_count().max(1))?;
    if let Some(table) = open.doc.pointer_mut(&open.pointer) {
        change(table);
    }
    open.target.save_doc(context, &open.doc, tool)
}

pub fn add_table_row(context: &Context, arguments: &Value) -> Result<String, String> {
    let open = open_table(context, arguments, "add_table_row")?;
    let table = open.doc.pointer(&open.pointer).cloned().unwrap_or_default();
    guard_structure(&table)?;
    let (rows, columns) = (row_count(&table), column_count(&table));
    if rows >= MAX_ROWS {
        return Err(format!("a table can hold at most {MAX_ROWS} rows"));
    }
    let after = match args::optional_integer(arguments, "after_row")? {
        Some(_) => position(arguments, "after_row", rows, "row")? + 1,
        None => rows,
    };
    let new_row = contents(context, &cell_texts(arguments, "cells")?, None, columns, "columns")?;
    finish(context, open, arguments, "add_table_row", |table| insert_row(table, after, new_row))
}

pub fn delete_table_row(context: &Context, arguments: &Value) -> Result<String, String> {
    let open = open_table(context, arguments, "delete_table_row")?;
    let table = open.doc.pointer(&open.pointer).cloned().unwrap_or_default();
    guard_structure(&table)?;
    let row = position(arguments, "row", row_count(&table), "row")?;
    if row == 0 {
        return Err("row 1 is the header row and cannot be deleted; use edit_table_cell to change it".to_string());
    }
    finish(context, open, arguments, "delete_table_row", |table| remove_row(table, row))
}

pub fn add_table_column(context: &Context, arguments: &Value) -> Result<String, String> {
    let open = open_table(context, arguments, "add_table_column")?;
    let table = open.doc.pointer(&open.pointer).cloned().unwrap_or_default();
    guard_structure(&table)?;
    let (rows, columns) = (row_count(&table), column_count(&table));
    if columns >= MAX_COLUMNS {
        return Err(format!("a table can hold at most {MAX_COLUMNS} columns"));
    }
    let header = args::text(arguments, "header")?;
    if header.contains('\n') {
        return Err("header must be one line".to_string());
    }
    let after = match args::optional_integer(arguments, "after_column")? {
        Some(0) => 0,
        Some(_) => position(arguments, "after_column", columns, "column")? + 1,
        None => columns,
    };
    let column = contents(context, &cell_texts(arguments, "cells")?, Some(header), rows.max(1), "rows")?;
    finish(context, open, arguments, "add_table_column", |table| insert_column(table, after, column))
}

pub fn delete_table_column(context: &Context, arguments: &Value) -> Result<String, String> {
    let open = open_table(context, arguments, "delete_table_column")?;
    let table = open.doc.pointer(&open.pointer).cloned().unwrap_or_default();
    guard_structure(&table)?;
    let columns = column_count(&table);
    let column = position(arguments, "column", columns, "column")?;
    if columns == 1 {
        return Err("this is the only column; delete the table's text with edit_lines instead".to_string());
    }
    finish(context, open, arguments, "delete_table_column", |table| remove_column(table, column))
}
