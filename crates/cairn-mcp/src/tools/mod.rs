mod args;
mod doc;
mod edit;
mod file_guard;
mod files;
mod list;
mod organize;
mod outline;
mod read;
mod schemas;
mod schemas_write;
mod search;
mod write;

use cairn_store::Store;
use serde_json::Value;
use std::path::Path;

pub struct Context<'a> {
    pub store: &'a Store,
    pub files_dir: &'a Path,
}

pub fn definitions() -> Vec<Value> {
    let mut all = schemas::read_tools();
    all.extend(schemas_write::write_tools());
    all
}

pub fn is_known(name: &str) -> bool {
    definitions().iter().any(|tool| tool["name"] == name)
}

pub fn call(context: &Context, name: &str, arguments: &Value) -> Result<String, String> {
    match name {
        "list_spaces" => list::list_spaces(context),
        "list_tree" => list::list_tree(context, arguments),
        "search" => search::search(context, arguments),
        "read_page" => read::read_page(context, arguments),
        "create_page" => write::create_page(context, arguments),
        "create_folder" => write::create_folder(context, arguments),
        "update_page" => write::update_page(context, arguments),
        "append_to_page" => write::append_to_page(context, arguments),
        "edit_page" => edit::edit_page(context, arguments),
        "rename_node" => organize::rename_node(context, arguments),
        "move_node" => organize::move_node(context, arguments),
        "attach_file" => files::attach_file(context, arguments),
        _ => Err(format!("unknown tool: {name}")),
    }
}

pub fn snapshot(node: &cairn_store::Node) -> String {
    serde_json::to_string(node).unwrap_or_default()
}
