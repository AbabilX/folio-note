use super::paths::backup_paths;
use crate::commands::{Db, FilesDir};
use folio_backup::auto::{load_settings, run_now_if_due};
use std::thread;
use std::time::Duration;
use tauri::{AppHandle, Manager};

const START_DELAY: Duration = Duration::from_secs(60);
const CHECK_EVERY: Duration = Duration::from_secs(24 * 60 * 60);

fn check_once(app: &AppHandle) {
    let Ok(paths) = backup_paths(app) else {
        return;
    };
    let settings = load_settings(&paths.settings_file);
    let db = app.state::<Db>();
    let files_dir = app.state::<FilesDir>();
    let _ = run_now_if_due(&db.0, &files_dir.0, &paths.work_dir, &settings);
}

pub fn start_auto_backup(app: AppHandle) {
    thread::spawn(move || {
        thread::sleep(START_DELAY);
        loop {
            check_once(&app);
            thread::sleep(CHECK_EVERY);
        }
    });
}
