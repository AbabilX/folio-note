use super::rules::key_from_label;
use super::{ActiveSpace, OpenPreviews};
use crate::commands::{Db, lock};
use folio_store::{Node, preview_doc};
use serde::Serialize;
use tauri::{AppHandle, Emitter, State, WebviewWindow};

const OPEN_NODE_EVENT: &str = "folio://open-node";

#[derive(Serialize)]
pub struct PreviewView {
    title: String,
    content: String,
    default_space_id: Option<i64>,
}

#[derive(Serialize, Clone)]
struct OpenNode {
    space_id: i64,
    node_id: i64,
}

fn own_key(window: &WebviewWindow) -> Result<u64, String> {
    key_from_label(window.label()).ok_or_else(|| "only a preview window can do this".to_string())
}

/// A preview window asks for its own content (never another window's).
#[tauri::command]
pub fn get_preview(window: WebviewWindow, open: State<OpenPreviews>, active: State<ActiveSpace>) -> Result<PreviewView, String> {
    let preview = open.get(own_key(&window)?).ok_or("this preview is gone")?;
    let default_space_id = active.0.lock().ok().and_then(|space| *space);
    Ok(PreviewView { title: preview.title, content: preview_doc(&preview.markdown), default_space_id })
}

#[tauri::command]
pub fn save_preview(app: AppHandle, window: WebviewWindow, db: State<Db>, open: State<OpenPreviews>, space_id: i64) -> Result<Node, String> {
    let key = own_key(&window)?;
    let preview = open.get(key).ok_or("this preview is gone")?;
    let page = lock(&db)?.save_preview_as_page(space_id, &preview.title, &preview.markdown)?;
    open.remove(key);
    let _ = app.emit_to("main", OPEN_NODE_EVENT, OpenNode { space_id: page.space_id, node_id: page.id });
    crate::background::show_main(&app);
    let _ = window.close();
    Ok(page)
}

#[tauri::command]
pub fn close_preview(window: WebviewWindow, open: State<OpenPreviews>) -> Result<(), String> {
    open.remove(own_key(&window)?);
    window.close().map_err(|error| error.to_string())
}

#[tauri::command]
pub fn set_active_space(active: State<ActiveSpace>, space_id: Option<i64>) {
    if let Ok(mut current) = active.0.lock() {
        *current = space_id;
    }
}
