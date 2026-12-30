use super::waiting_link::WaitingLink;
use super::{OpenedPage, ShareServer, hold, in_background, jobs};
use crate::commands::{Db, FilesDir};
use folio_share::{Content, Problem, Target, code_from_text, is_code, look, save_opened};
use folio_store::Node;
use serde::Serialize;
use tauri::{AppHandle, Manager, State};

#[derive(Serialize)]
pub struct SharedPage {
    title: String,
    owner: String,
    files: usize,
    bytes: u64,
    content: Content,
}

/// The link that the app was opened with, once.
#[tauri::command]
pub fn take_shared_link(waiting: State<WaitingLink>) -> Option<String> {
    waiting.take()
}

/// Reads a shared page or folder, by its code or by the link a person pasted. Saves nothing.
#[tauri::command]
pub async fn look_at_shared(app: AppHandle, link: String) -> Result<SharedPage, Problem> {
    in_background(app, move |app| {
        let code = if is_code(&link) { link } else { code_from_text(&link).ok_or(Problem::BadLink)? };
        let server = app.state::<ShareServer>();
        let opened = jobs::run(app, None, |meter| look(server.api()?, &code, meter))?;
        let shown = SharedPage { title: opened.title.clone(), owner: opened.owner.clone(), files: opened.file_count(), bytes: opened.bytes(), content: opened.content.clone() };
        *hold(&app.state::<OpenedPage>().0) = Some(opened);
        Ok(shown)
    })
    .await
}

/// Saves what was looked at last. `content` is its text after the editor
/// cleaned it; the files are the ones that Rust read itself.
#[tauri::command]
pub async fn save_shared(app: AppHandle, space_id: i64, content: String) -> Result<Node, Problem> {
    in_background(app, move |app| {
        let content = Content::from_text(&content)?;
        let opened = hold(&app.state::<OpenedPage>().0).clone().ok_or(Problem::BadLink)?;
        let (server, db, files_dir) = (app.state::<ShareServer>(), app.state::<Db>(), app.state::<FilesDir>());
        let target = Target { store: &db.0, files_dir: &files_dir.0, space_id };
        let node = jobs::run(app, None, |meter| save_opened(server.api()?, &opened, &content, &target, meter))?;
        *hold(&app.state::<OpenedPage>().0) = None;
        Ok(node)
    })
    .await
}

/// The person closed the window of the shared page.
#[tauri::command]
pub fn close_shared(opened: State<OpenedPage>, jobs: State<jobs::Jobs>) {
    jobs.cancel();
    *hold(&opened.0) = None;
}
