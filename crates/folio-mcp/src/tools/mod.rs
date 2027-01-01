mod argument_body;
mod argument_help;
mod argument_names;
mod args;
mod attachment_docx;
mod attachment_image;
mod attachment_pdf;
mod attachment_pptx;
mod attachment_sheet;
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
mod dispatch;
mod doc;
mod docx_markdown;
mod docx_parts;
mod draw_picture;
mod edit;
mod essentials;
mod file_guard;
mod files;
mod files_text;
mod grep;
mod lines;
mod list;
mod look;
mod make_pdf;
mod numbered;
mod office_zip;
mod organize;
mod outline;
mod pdf_text;
mod pptx_slide;
mod revision;
mod schemas;
mod schemas_make;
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
mod sheet_text;
mod spaces;
mod summary;
mod svg_picture;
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
mod worker;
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
        all.extend(schemas_make::make_tools());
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
    let checked = argument_help::check(name, arguments)?;
    let outcome = dispatch::run(context, name, &checked.arguments);
    let answer = outcome.map_err(|message| checked.explain(context, message))?;
    Ok(match checked.note() {
        Some(note) => format!("{answer}\n\n{note}"),
        None => answer,
    })
}

pub fn call_content(context: &Context, name: &str, arguments: &Value) -> Result<Vec<Value>, String> {
    if name == "read_attachment" {
        return read_attachment_content(context, arguments);
    }
    call(context, name, arguments).map(|text| vec![json!({ "type": "text", "text": text })])
}

fn read_attachment_content(context: &Context, arguments: &Value) -> Result<Vec<Value>, String> {
    let checked = argument_help::check("read_attachment", arguments)?;
    let outcome = read_attachment::read_content(context, &checked.arguments);
    let mut content = outcome.map_err(|message| checked.explain(context, message))?;
    content.extend(checked.note().map(|note| json!({ "type": "text", "text": note })));
    Ok(content)
}

/// Runs a worker instead of the server when this copy was started as one.
pub fn run_as_worker(args: &[String]) -> Option<std::process::ExitCode> {
    if attachment_pdf::worker_requested(args) {
        return Some(attachment_pdf::worker_main(args));
    }
    if attachment_sheet::worker_requested(args) {
        return Some(attachment_sheet::worker_main());
    }
    svg_picture::worker_requested(args).then(svg_picture::worker_main)
}

pub fn snapshot(node: &folio_store::Node) -> String {
    serde_json::to_string(node).unwrap_or_default()
}
