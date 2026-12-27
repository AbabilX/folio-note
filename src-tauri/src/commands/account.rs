//! The optional AbabilX sign-in. The page gets a name and a picture, never a
//! token, and nothing here reads a note.
use crate::background;
use folio_account::{Account, AccountStatus, Config, Problem, SignedOut};
use std::path::Path;
use tauri::async_runtime::spawn_blocking;
use tauri::{AppHandle, Manager, State};

pub fn open(app: &AppHandle, data_dir: &Path) -> Account {
    Account::new(Config::from_build(), data_dir, &app.package_info().version.to_string())
}

pub fn open_browser(url: &str) -> Result<(), String> {
    tauri_plugin_opener::open_url(url, None::<&str>).map_err(|error| error.to_string())
}

#[tauri::command(async)]
pub fn account_status(account: State<Account>) -> AccountStatus {
    account.status()
}

/// Waits until the person is back from the browser, on a thread of its own.
#[tauri::command]
pub async fn account_sign_in(app: AppHandle) -> Result<AccountStatus, Problem> {
    let waiting = spawn_blocking(move || {
        let outcome = app.state::<Account>().sign_in(open_browser);
        if outcome.is_ok() {
            background::show_main(&app);
        }
        outcome
    });
    waiting.await.unwrap_or(Err(Problem::Unreachable))
}

#[tauri::command(async)]
pub fn account_open_again(account: State<Account>) -> bool {
    account.open_again(open_browser)
}

#[tauri::command]
pub fn account_cancel(account: State<Account>) {
    account.cancel();
}

#[tauri::command(async)]
pub fn account_refresh(account: State<Account>) -> AccountStatus {
    account.refresh()
}

#[tauri::command(async)]
pub fn account_sign_out(account: State<Account>) -> SignedOut {
    account.sign_out()
}

#[tauri::command(async)]
pub fn account_forget(account: State<Account>) {
    account.forget();
}
