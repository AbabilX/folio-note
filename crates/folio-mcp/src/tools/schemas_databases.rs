use super::schemas::{id_field, text_field, tool};
use serde_json::{Value, json};

const KINDS: &str = "text, number, select, multi_select, date, checkbox or url";
const VIEW_KINDS: &str = "table, board, calendar, gallery or list";
const GROUP_BY: &str = "Field name to group by (Status, select, multi_select, checkbox), or for a calendar the date field (Date or a date field).";
const VALUES: &str = "Field name to value. select: an option name; multi_select: a list of names (missing options are created); number; checkbox: true/false; date: YYYY-MM-DD; text and url: a string. Also the built-in Status (todo, doing, done), Date, Tags (list) and Link. null clears.";

fn names(description: &str) -> Value {
    json!({ "type": "array", "items": { "type": "string" }, "description": description })
}

fn field_properties() -> Value {
    json!({ "name": text_field("Field name, unique in the database."), "kind": text_field(KINDS), "options": names("Option names, only for select and multi_select.") })
}

fn view_properties() -> Value {
    json!({ "kind": text_field(VIEW_KINDS), "name": text_field("Optional view name."), "group_by": text_field(GROUP_BY) })
}

fn database_id() -> Value {
    id_field("Page id of the database.")
}

fn create_tool() -> Value {
    tool(
        "create_database",
        "Create a database: a page whose child pages are rows, with custom fields and views. All or nothing. To show it live inside a page, add a paragraph holding only [Title](folio://database/<id>).",
        json!({
            "space_id": id_field("Space id from list_spaces."),
            "parent_id": id_field("Optional: folder or page to put it in."),
            "title": text_field("Title of the database."),
            "fields": { "type": "array", "items": { "type": "object", "properties": field_properties(), "required": ["name", "kind"] } },
            "views": { "type": "array", "items": { "type": "object", "properties": view_properties(), "required": ["kind"] }, "description": "Optional; without it there is one table view." }
        }),
        &["space_id", "title"],
        false,
    )
}

fn where_property() -> Value {
    json!({
        "type": "array",
        "description": "Rows must match all. Fields: custom, Title, Status, Date, Tags, Link.",
        "items": { "type": "object", "properties": {
            "field": { "type": "string" },
            "op": { "type": "string", "enum": ["is", "is_not", "contains", "gt", "gte", "lt", "lte", "empty", "not_empty"] },
            "value": { "description": "Option name, number, YYYY-MM-DD, true/false or text. None for empty and not_empty." }
        }, "required": ["field", "op"] }
    })
}

fn sort_property() -> Value {
    json!({ "type": "object", "properties": { "field": { "type": "string" }, "descending": { "type": "boolean" } }, "required": ["field"], "description": "Empty values sort last." })
}

fn row_tools() -> Vec<Value> {
    vec![
        tool(
            "read_database",
            "Read a database: its fields with kind and option names, its views, and the rows as a markdown table that starts with the page id. To find or order rows use where and sort instead of counting by eye. Paged: 50 rows per call, up to 200.",
            json!({
                "database_id": database_id(),
                "limit": { "type": "integer", "minimum": 1, "maximum": 200 },
                "offset": { "type": "integer", "minimum": 0, "description": "Skip this many rows." },
                "where": where_property(),
                "sort": sort_property(),
                "columns": names("Field names to show; page and Title always show.")
            }),
            &["database_id"],
            true,
        ),
        tool(
            "add_database_row",
            "Add a row (a page) to a database, with values by field name and an optional markdown body. All or nothing.",
            json!({
                "database_id": database_id(),
                "title": text_field("Title of the row."),
                "values": { "type": "object", "description": VALUES },
                "markdown": text_field("Optional page body.")
            }),
            &["database_id", "title"],
            false,
        ),
        tool(
            "set_row_values",
            "Change values of one database row by field name; fields left out stay. All or nothing. Locked rows are refused.",
            json!({ "page_id": id_field("Page id of the row."), "values": { "type": "object", "description": VALUES } }),
            &["page_id", "values"],
            false,
        ),
    ]
}

fn add_field_tool() -> Value {
    let mut properties = field_properties();
    properties["database_id"] = database_id();
    tool("add_database_field", "Add a custom field to a database. Locked databases are refused.", properties, &["database_id", "name", "kind"], false)
}

fn delete_field_tool() -> Value {
    let mut tool = tool(
        "delete_database_field",
        "Delete a custom field and its value in every row. This cannot be undone from Trash; only do it when the user asks.",
        json!({ "database_id": database_id(), "field": text_field("Field name.") }),
        &["database_id", "field"],
        false,
    );
    tool["annotations"]["destructiveHint"] = json!(true);
    tool
}

fn update_field_tool() -> Value {
    tool(
        "update_database_field",
        "Rename a database field, or add, rename or remove its options. Removing an option clears it from every row. All or nothing.",
        json!({
            "database_id": database_id(),
            "field": text_field("Current field name."),
            "new_name": text_field("Optional new name."),
            "add_options": names("Option names to add."),
            "rename_options": { "type": "array", "items": { "type": "object", "properties": { "from": { "type": "string" }, "to": { "type": "string" } }, "required": ["from", "to"] } },
            "remove_options": names("Option names to remove.")
        }),
        &["database_id", "field"],
        false,
    )
}

fn add_view_tool() -> Value {
    let mut properties = view_properties();
    properties["database_id"] = database_id();
    tool("add_database_view", "Add a view to a database. Locked databases are refused.", properties, &["database_id", "kind"], false)
}

pub fn database_tools() -> Vec<Value> {
    let mut all = vec![create_tool()];
    all.extend(row_tools());
    all.extend([add_field_tool(), update_field_tool(), delete_field_tool(), add_view_tool()]);
    all
}
