use serde_json::{Value, json};

pub const MAX_ROWS: usize = 500;
pub const MAX_COLUMNS: usize = 30;

fn rows(table: &Value) -> &[Value] {
    table["content"].as_array().map_or(&[], Vec::as_slice)
}

fn cells(row: &Value) -> &[Value] {
    row["content"].as_array().map_or(&[], Vec::as_slice)
}

pub fn row_count(table: &Value) -> usize {
    rows(table).len()
}

pub fn column_count(table: &Value) -> usize {
    rows(table).first().map_or(0, |row| cells(row).len())
}

pub fn has_merged_cells(table: &Value) -> bool {
    let spans = |cell: &Value, key: &str| cell["attrs"][key].as_i64().unwrap_or(1) != 1;
    rows(table).iter().flat_map(cells).any(|cell| spans(cell, "colspan") || spans(cell, "rowspan"))
}

fn new_cell(kind: &str, align: &Value, content: Value) -> Value {
    json!({ "type": kind, "attrs": { "colspan": 1, "rowspan": 1, "colwidth": null, "align": align }, "content": content })
}

fn header_align(table: &Value, column: usize) -> Value {
    let header = rows(table).first().map_or(&[][..], cells);
    header.get(column).map_or(Value::Null, |cell| cell["attrs"]["align"].clone())
}

pub fn insert_row(table: &mut Value, after_row: usize, contents: Vec<Value>) {
    let width = column_count(table);
    let cells: Vec<Value> = (0..width).map(|column| new_cell("tableCell", &header_align(table, column), contents[column].clone())).collect();
    if let Some(all) = table["content"].as_array_mut() {
        all.insert(after_row, json!({ "type": "tableRow", "content": cells }));
    }
}

pub fn remove_row(table: &mut Value, row: usize) {
    if let Some(all) = table["content"].as_array_mut() {
        all.remove(row);
    }
}

pub fn insert_column(table: &mut Value, after_column: usize, contents: Vec<Value>) {
    let Some(all) = table["content"].as_array_mut() else {
        return;
    };
    for (index, row) in all.iter_mut().enumerate() {
        let kind = if index == 0 { "tableHeader" } else { "tableCell" };
        let at = after_column.min(cells(row).len());
        if let Some(row_cells) = row["content"].as_array_mut() {
            row_cells.insert(at, new_cell(kind, &Value::Null, contents[index].clone()));
        }
    }
}

pub fn remove_column(table: &mut Value, column: usize) {
    let Some(all) = table["content"].as_array_mut() else {
        return;
    };
    for row in all {
        if let Some(row_cells) = row["content"].as_array_mut().filter(|row_cells| column < row_cells.len()) {
            row_cells.remove(column);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn cell(kind: &str, text: &str) -> Value {
        json!({ "type": kind, "attrs": { "colspan": 1, "rowspan": 1, "colwidth": null, "align": "right" }, "content": [{ "type": "paragraph", "content": [{ "type": "text", "text": text }] }] })
    }

    fn table() -> Value {
        json!({ "type": "table", "content": [
            { "type": "tableRow", "content": [cell("tableHeader", "a"), cell("tableHeader", "b")] },
            { "type": "tableRow", "content": [cell("tableCell", "1"), cell("tableCell", "2")] },
        ] })
    }

    #[test]
    fn counts_rows_and_columns() {
        assert_eq!((row_count(&table()), column_count(&table())), (2, 2));
        assert_eq!((row_count(&json!({})), column_count(&json!({}))), (0, 0));
    }

    #[test]
    fn new_rows_take_alignment_from_the_header() {
        let mut shaped = table();
        insert_row(&mut shaped, 2, vec![json!([]), json!([])]);
        assert_eq!(row_count(&shaped), 3);
        assert_eq!(shaped["content"][2]["content"][1]["attrs"]["align"], "right");
        assert_eq!(shaped["content"][2]["content"][0]["type"], "tableCell");
    }

    #[test]
    fn new_columns_keep_the_header_cell_type() {
        let mut shaped = table();
        insert_column(&mut shaped, 1, vec![json!([]), json!([])]);
        assert_eq!(column_count(&shaped), 3);
        assert_eq!(shaped["content"][0]["content"][1]["type"], "tableHeader");
        assert_eq!(shaped["content"][1]["content"][1]["type"], "tableCell");
        remove_column(&mut shaped, 1);
        assert_eq!(shaped, table().as_object().map(|_| {
            let mut again = table();
            for row in again["content"].as_array_mut().unwrap() {
                for cell in row["content"].as_array_mut().unwrap() {
                    cell["attrs"]["align"] = json!("right");
                }
            }
            again
        }).unwrap());
    }

    #[test]
    fn merged_cells_are_noticed() {
        let mut merged = table();
        assert!(!has_merged_cells(&merged));
        merged["content"][1]["content"][0]["attrs"]["rowspan"] = json!(2);
        assert!(has_merged_cells(&merged));
    }
}
