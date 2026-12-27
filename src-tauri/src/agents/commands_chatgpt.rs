//! The ChatGPT sign-in and its settings. The page gets an email and model
//! names, never a token.
use crate::background;
use crate::commands::account::open_browser;
use folio_agent_chatgpt::{ChatGpt, Model, Problem, SignedOut, Status};
use tauri::async_runtime::spawn_blocking;
use tauri::{AppHandle, Manager, State};

#[tauri::command(async)]
pub fn chatgpt_status(chatgpt: State<ChatGpt>) -> Status {
    chatgpt.status()
}

/// Waits until the person is back from the browser, on a thread of its own.
#[tauri::command]
pub async fn chatgpt_sign_in(app: AppHandle, another: bool) -> Result<Status, Problem> {
    let waiting = spawn_blocking(move || {
        let outcome = app.state::<ChatGpt>().sign_in(another, open_browser);
        if outcome.is_ok() {
            background::show_main(&app);
        }
        outcome
    });
    waiting.await.unwrap_or(Err(Problem::Unreachable))
}

#[tauri::command(async)]
pub fn chatgpt_open_again(chatgpt: State<ChatGpt>) -> bool {
    chatgpt.open_again(open_browser)
}

#[tauri::command]
pub fn chatgpt_cancel(chatgpt: State<ChatGpt>) {
    chatgpt.cancel();
}

#[tauri::command(async)]
pub fn chatgpt_sign_out(chatgpt: State<ChatGpt>) -> SignedOut {
    chatgpt.sign_out()
}

#[tauri::command(async)]
pub fn chatgpt_welcome_seen(chatgpt: State<ChatGpt>) -> Result<Status, String> {
    chatgpt.welcome_seen()
}

#[tauri::command(async)]
pub fn list_chatgpt_models(chatgpt: State<ChatGpt>) -> Result<Vec<Model>, String> {
    chatgpt.models().map_err(|error| error.text)
}

#[tauri::command(async)]
pub fn set_chatgpt_model(chatgpt: State<ChatGpt>, model: String) -> Result<Status, String> {
    chatgpt.set_model(&model)
}
