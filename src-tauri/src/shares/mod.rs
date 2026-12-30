//! Sharing a page or folder by link, and opening what somebody else shared.
//! Everything that goes over the network is in `folio-share`; the web page only
//! hands over the text and shows what comes back.
mod jobs;
pub mod open_commands;
pub mod share_commands;
mod waiting_link;

use folio_account::ShareAddresses;
use folio_share::{Api, Opened, Problem};
use jobs::Jobs;
use std::sync::{Mutex, MutexGuard, PoisonError};
use tauri::{AppHandle, Manager};
use waiting_link::WaitingLink;

/// The server of shared pages. None in a build without addresses.
pub struct ShareServer(Option<Api>);

impl ShareServer {
    fn api(&self) -> Result<&Api, Problem> {
        self.0.as_ref().ok_or(Problem::Unavailable)
    }
}

/// The shared page that is shown now and not saved yet.
#[derive(Default)]
pub struct OpenedPage(Mutex<Option<Opened>>);

fn hold<T>(lock: &Mutex<T>) -> MutexGuard<'_, T> {
    lock.lock().unwrap_or_else(PoisonError::into_inner)
}

pub fn setup(app: &AppHandle) {
    let version = app.package_info().version.to_string();
    app.manage(ShareServer(ShareAddresses::from_build().map(|addresses| Api::new(addresses, &version))));
    app.manage(Jobs::default());
    app.manage(OpenedPage::default());
    app.manage(WaitingLink::default());
    waiting_link::listen(app);
}

/// Network and disk work, away from the window's own thread.
async fn in_background<T: Send + 'static>(app: AppHandle, work: impl FnOnce(&AppHandle) -> Result<T, Problem> + Send + 'static) -> Result<T, Problem> {
    tauri::async_runtime::spawn_blocking(move || work(&app)).await.unwrap_or(Err(Problem::ServerError))
}
