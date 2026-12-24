mod args;
mod attachment_docx;
mod attachment_image;
mod attachment_pdf;
mod attachment_source;
mod attachment_text;
mod backlinks;
mod batch;
mod database_cells;
mod database_create;
mod database_describe;
mod database_fields;
mod database_input;
mod database_mark;
mod database_names;
mod database_options;
mod database_read;
mod database_rows;
mod database_snapshots;
mod database_views;
mod doc;
mod docx_markdown;
mod docx_parts;
mod edit;
mod essentials;
mod file_guard;
mod files;
mod files_text;
mod grep;
mod lines;
mod list;
mod look;
mod numbered;
mod organize;
mod outline;
mod pdf_text;
mod revision;
mod schemas;
mod schemas_databases;
mod schemas_lines;
mod schemas_look;
mod schemas_overview;
mod schemas_preview;
mod schemas_properties;
mod schemas_table;
mod schemas_templates;
mod schemas_more;
mod schemas_write;
mod search;
mod search_pages;
mod sections;
mod spaces;
mod summary;
mod table;
mod table_edit;
mod table_shape;
mod target;
mod templates;
mod task_due;
mod task_list;
mod tasks;
mod place;
mod preview;
mod preview_launch;
mod properties;
mod property_search;
mod read_attachment;
mod recent;
mod recent_time;
mod text_file;
mod trash;
mod write;

use folio_store::Store;
use serde_json::{Value, json};
use std::path::Path;
use std::sync::OnceLock;

pub struct Context<'a> {
    pub store: &'a Store,
    pub files_dir: &'a Path,
    /// Start Folio Note when a preview is queued (only when this server uses the app's own notes).
    pub launch_app: bool,
}

pub fn definitions() -> &'static [Value] {
    static ALL: OnceLock<Vec<Value>> = OnceLock::new();
    ALL.get_or_init(|| {
        let mut all = schemas::read_tools();
        all.extend(schemas_lines::line_tools());
        all.extend(schemas_write::write_tools());
        all.extend(schemas_more::more_tools());
        all.extend(schemas_look::look_tools());
        all.extend(schemas_overview::overview_tools());
        all.extend(schemas_table::table_tools());
        all.extend(schemas_templates::template_tools());
        all.extend(schemas_preview::preview_tools());
        all.extend(schemas_properties::property_tools());
        all.extend(schemas_databases::database_tools());
        all
    })
}

pub fn is_known(name: &str) -> bool {
    definitions().iter().any(|tool| tool["name"] == name)
}

pub fn call(context: &Context, name: &str, arguments: &Value) -> Result<String, String> {
    match name {
        "list_spaces" => list::list_spaces(context),
        "list_tree" => list::list_tree(context, arguments),
        "list_trash" => trash::list_trash(context, arguments),
        "search" => search::search(context, arguments),
        "grep" => grep::grep(context, arguments),
        "read_page" => lines::read_page(context, arguments),
        "read_file" => lines::read_file(context, arguments),
        "page_outline" => sections::page_outline(context, arguments),
        "create_page" => write::create_page(context, arguments),
        "create_folder" => write::create_folder(context, arguments),
        "create_file" => files_text::create_file(context, arguments),
        "update_page" => write::update_page(context, arguments),
        "append_to_page" => write::append_to_page(context, arguments),
        "write_file" => files_text::write_file(context, arguments),
        "edit_page" => edit::edit_page(context, arguments),
        "edit_lines" => lines::edit_lines(context, arguments),
        "insert_lines" => lines::insert_lines(context, arguments),
        "delete_lines" => lines::delete_lines(context, arguments),
        "replace_section" => sections::replace_section(context, arguments),
        "set_task" => tasks::set_task(context, arguments),
        "edit_table_cell" => table::edit_table_cell(context, arguments),
        "rename_node" => organize::rename_node(context, arguments),
        "move_node" => organize::move_node(context, arguments),
        "duplicate_node" => organize::duplicate_node(context, arguments),
        "trash_node" => trash::trash_node(context, arguments),
        "restore_node" => trash::restore_node(context, arguments),
        "attach_file" => files::attach_file(context, arguments),
        "read_attachment" => read_attachment::read_text_only(context, arguments),
        "create_space" => spaces::create_space(context, arguments),
        "rename_space" => spaces::rename_space(context, arguments),
        "set_icon" => look::set_icon(context, arguments),
        "list_icons" => look::list_icons(),
        "lock_page" => look::lock_page(context, arguments),
        "pin_node" => essentials::pin_node(context, arguments),
        "unpin_node" => essentials::unpin_node(context, arguments),
        "list_essentials" => essentials::list_essentials(context),
        "list_tasks" => task_list::list_tasks(context, arguments),
        "backlinks" => backlinks::backlinks(context, arguments),
        "recent_pages" => recent::recent_pages(context, arguments),
        "add_table_row" => table_edit::add_table_row(context, arguments),
        "delete_table_row" => table_edit::delete_table_row(context, arguments),
        "add_table_column" => table_edit::add_table_column(context, arguments),
        "delete_table_column" => table_edit::delete_table_column(context, arguments),
        "list_templates" => templates::list_templates(context),
        "create_from_template" => templates::create_from_template(context, arguments),
        "open_daily_note" => templates::open_daily_note(context, arguments),
        "show_preview" => preview::show_preview(context, arguments),
        "set_properties" => properties::set_properties(context, arguments),
        "list_tags" => property_search::list_tags(context, arguments),
        "find_pages" => property_search::find_pages(context, arguments),
        "create_database" => database_create::create_database(context, arguments),
        "read_database" => database_read::read_database(context, arguments),
        "add_database_row" => database_rows::add_database_row(context, arguments),
        "set_row_values" => database_rows::set_row_values(context, arguments),
        "add_database_field" => database_fields::add_database_field(context, arguments),
        "update_database_field" => database_fields::update_database_field(context, arguments),
        "delete_database_field" => database_fields::delete_database_field(context, arguments),
        "add_database_view" => database_views::add_database_view(context, arguments),
        "batch" => batch::batch(context, arguments),
        _ => Err(format!("unknown tool: {name}")),
    }
}

pub fn call_content(context: &Context, name: &str, arguments: &Value) -> Result<Vec<Value>, String> {
    if name == "read_attachment" {
        return read_attachment::read_content(context, arguments);
    }
    call(context, name, arguments).map(|text| vec![json!({ "type": "text", "text": text })])
}

pub fn pdf_worker_requested(args: &[String]) -> bool {
    attachment_pdf::worker_requested(args)
}

pub fn pdf_worker_main(args: &[String]) -> std::process::ExitCode {
    attachment_pdf::worker_main(args)
}

pub fn snapshot(node: &folio_store::Node) -> String {
    serde_json::to_string(node).unwrap_or_default()
}
