use super::CurrentPdf;
use super::window::is_pdf_window;
use crate::commands::{Db, lock};
use folio_store::Node;
use tauri::{State, WebviewWindow};

const MAX_PROBLEM_CHARS: usize = 200;

fn only_pdf_window(window: &WebviewWindow) -> Result<(), String> {
    if is_pdf_window(window.label()) { Ok(()) } else { Err("only the PDF window can do this".to_string()) }
}

/// The page this window has to draw.
#[tauri::command]
pub fn pdf_page(window: WebviewWindow, current: State<CurrentPdf>, db: State<Db>) -> Result<Node, String> {
    only_pdf_window(&window)?;
    lock(&db)?.get_node(current.page_id().ok_or("no PDF is being made")?)
}

/// The window drew the page, or says why it could not.
#[tauri::command]
pub fn pdf_drawn(window: WebviewWindow, current: State<CurrentPdf>, problem: Option<String>) -> Result<(), String> {
    only_pdf_window(&window)?;
    current.report(problem.map_or(Ok(()), |text| Err(text.chars().take(MAX_PROBLEM_CHARS).collect())));
    Ok(())
}
