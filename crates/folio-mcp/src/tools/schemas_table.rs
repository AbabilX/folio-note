use super::schemas::{id_field, text_field, tool};
use super::schemas_lines::{line_field, revision_field};
use serde_json::{Value, json};

fn cells_field(description: &str) -> Value {
    json!({ "type": "array", "maxItems": 100, "items": { "type": "string" }, "description": description })
}

pub fn table_tools() -> Vec<Value> {
    vec![
        tool(
            "add_table_row",
            "Add a row to a table (at most 500 rows). table_index counts from 1. Rows count from 1 and row 1 is the header. The new row goes after after_row (default: at the end). Cells are one line of inline markdown each; missing cells stay empty. Tables with merged cells are refused.",
            json!({
                "page_id": id_field("Page id."),
                "table_index": line_field("1 = first table on the page."),
                "cells": cells_field("Optional: the new row's cells, left to right."),
                "after_row": line_field("Optional: insert after this row (1 = right below the header)."),
                "if_revision": revision_field()
            }),
            &["page_id", "table_index"],
            false,
        ),
        tool(
            "delete_table_row",
            "Delete one row of a table. The header row (row 1) cannot be deleted.",
            json!({ "page_id": id_field("Page id."), "table_index": line_field("1 = first table on the page."), "row": line_field("Row to delete, 2 or higher."), "if_revision": revision_field() }),
            &["page_id", "table_index", "row"],
            false,
        ),
        tool(
            "add_table_column",
            "Add a column to a table (at most 30 columns). It goes after after_column (0 = first; default: at the end). Cells are one line of inline markdown each.",
            json!({
                "page_id": id_field("Page id."),
                "table_index": line_field("1 = first table on the page."),
                "header": text_field("Text of the new column's header cell."),
                "cells": cells_field("Optional: the new column's cells below the header, top to bottom."),
                "after_column": line_field("Optional: insert after this column; 0 puts it first."),
                "if_revision": revision_field()
            }),
            &["page_id", "table_index", "header"],
            false,
        ),
        tool(
            "delete_table_column",
            "Delete one column of a table. The last remaining column cannot be deleted.",
            json!({ "page_id": id_field("Page id."), "table_index": line_field("1 = first table on the page."), "column": line_field("Column to delete, 1 = first."), "if_revision": revision_field() }),
            &["page_id", "table_index", "column"],
            false,
        ),
    ]
}
