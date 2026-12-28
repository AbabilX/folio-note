use super::hold;
use folio_share::{Meter, Problem};
use serde::Serialize;
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter, Manager};

const PROGRESS_EVENT: &str = "share-progress";

/// The one thing that is being sent or fetched now.
#[derive(Default)]
pub struct Jobs(Mutex<Option<Arc<Meter>>>);

#[derive(Clone, Serialize)]
struct Progress {
    /// The page that is sent, or null while a shared page is fetched.
    page_id: Option<i64>,
    done: u64,
    total: u64,
}

impl Jobs {
    pub fn cancel(&self) {
        if let Some(meter) = hold(&self.0).as_ref() {
            meter.cancel();
        }
    }

    fn take(&self, meter: Arc<Meter>) -> Result<(), Problem> {
        let mut running = hold(&self.0);
        if running.is_some() {
            return Err(Problem::Busy);
        }
        *running = Some(meter);
        Ok(())
    }
}

/// Runs one job and tells the windows how far it is. A second one has to wait.
pub fn run<T>(app: &AppHandle, page_id: Option<i64>, work: impl FnOnce(&Meter) -> Result<T, Problem>) -> Result<T, Problem> {
    let teller = app.clone();
    let meter = Arc::new(Meter::new(move |done, total| {
        let _ = teller.emit(PROGRESS_EVENT, Progress { page_id, done, total });
    }));
    app.state::<Jobs>().take(meter.clone())?;
    let outcome = work(&meter);
    *hold(&app.state::<Jobs>().0) = None;
    outcome
}
