use super::{ShareServer, in_background, jobs};
use crate::commands::{Db, FilesDir};
use folio_account::Account;
use folio_share::{Content, LiveLink, Preview, Problem, Sharing, preview};
use serde::Serialize;
use tauri::{AppHandle, Manager, State};

#[derive(Serialize)]
pub struct ShareReady {
    /// Links can be made: the build has a sign-in and the share addresses.
    share: bool,
    /// Links of others can be opened. That needs no account.
    open: bool,
}

#[tauri::command(async)]
pub fn share_ready(server: State<ShareServer>, account: State<Account>) -> ShareReady {
    let open = server.api().is_ok();
    ShareReady { share: open && account.status().available, open }
}

fn with_sharing<T>(app: &AppHandle, work: impl FnOnce(&Sharing) -> Result<T, Problem>) -> Result<T, Problem> {
    let server = app.state::<ShareServer>();
    let account = app.state::<Account>();
    let (db, files_dir) = (app.state::<Db>(), app.state::<FilesDir>());
    work(&Sharing { api: server.api()?, account: &account, store: &db.0, files_dir: &files_dir.0 })
}

#[tauri::command]
pub async fn share_link(app: AppHandle, page_id: i64) -> Result<Option<LiveLink>, Problem> {
    in_background(app, move |app| with_sharing(app, |sharing| sharing.link(page_id))).await
}

/// What would be sent. Asks nobody.
#[tauri::command]
pub async fn share_preview(app: AppHandle, content: String) -> Result<Preview, Problem> {
    in_background(app, move |app| preview(&app.state::<Db>().0, &app.state::<FilesDir>().0, &Content::from_text(&content)?)).await
}

#[tauri::command]
pub async fn share_send(app: AppHandle, page_id: i64, title: String, content: String, days: Option<u8>) -> Result<LiveLink, Problem> {
    in_background(app, move |app| {
        let content = Content::from_text(&content)?;
        jobs::run(app, Some(page_id), |meter| with_sharing(app, |sharing| sharing.send(page_id, &title, &content, days, meter)))
    })
    .await
}

#[tauri::command]
pub async fn share_set_days(app: AppHandle, page_id: i64, days: u8) -> Result<LiveLink, Problem> {
    in_background(app, move |app| with_sharing(app, |sharing| sharing.set_days(page_id, days))).await
}

#[tauri::command]
pub async fn share_turn_off(app: AppHandle, page_id: i64) -> Result<(), Problem> {
    in_background(app, move |app| with_sharing(app, |sharing| sharing.turn_off(page_id))).await
}

/// Stops what is being sent or fetched.
#[tauri::command]
pub fn share_cancel(jobs: State<jobs::Jobs>) {
    jobs.cancel();
}
