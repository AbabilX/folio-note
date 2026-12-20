pub mod auto;
mod create;
mod entry_rules;
pub mod export;
mod restore;
mod rotate;
mod stamp;
mod zip_out;

use folio_store::Store;
use std::sync::{Mutex, MutexGuard};

pub type Result<T> = std::result::Result<T, String>;

pub use create::create_backup;
pub use restore::{BackupSummary, inspect_backup, restore_backup};
pub use export::{ExportSummary, export_markdown, export_page_bundle};
pub use rotate::{backup_file_name, rotate};
pub use stamp::{local_now_seconds, now_seconds};

pub(crate) fn locked(store: &Mutex<Store>) -> Result<MutexGuard<'_, Store>> {
    store.lock().map_err(|_| "database is busy, try again".to_string())
}

pub(crate) fn io_error(action: &str, error: std::io::Error) -> String {
    format!("could not {action}: {error}")
}
