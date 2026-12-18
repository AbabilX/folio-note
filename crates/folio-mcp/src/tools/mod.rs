mod args;
mod batch;
mod doc;
mod edit;
mod file_guard;
mod files;
mod files_text;
mod grep;
mod lines;
mod list;
mod numbered;
mod organize;
mod outline;
mod revision;
mod schemas;
mod schemas_lines;
mod schemas_more;
mod schemas_write;
mod search;
mod search_pages;
mod sections;
mod summary;
mod table;
mod target;
mod tasks;
mod place;
mod text_file;
mod trash;
mod write;

use folio_store::Store;
use serde_json::Value;
use std::path::Path;
use std::sync::OnceLock;

pub struct Context<'a> {
    pub store: &'a Store,
    pub files_dir: &'a Path,
}

pub fn definitions() -> &'static [Value] {
    static ALL: OnceLock<Vec<Value>> = OnceLock::new();
    ALL.get_or_init(|| {
        let mut all = schemas::read_tools();
        all.extend(schemas_lines::line_tools());
        all.extend(schemas_write::write_tools());
        all.extend(schemas_more::more_tools());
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
        "batch" => batch::batch(context, arguments),
        _ => Err(format!("unknown tool: {name}")),
    }
}

pub fn snapshot(node: &folio_store::Node) -> String {
    serde_json::to_string(node).unwrap_or_default()
}
