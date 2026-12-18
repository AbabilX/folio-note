#[cfg(not(target_os = "windows"))]
use std::path::Path;
#[cfg(not(target_os = "windows"))]
use tauri::AppHandle;

#[cfg(target_os = "macos")]
pub fn prepare(archive: &Path, work_dir: &Path) -> Result<(), String> {
    let result = super::install_mac::replace_running_app(archive, work_dir);
    let _ = std::fs::remove_dir_all(work_dir);
    result
}

#[cfg(target_os = "macos")]
pub fn finish(app: &AppHandle) -> Result<(), String> {
    app.request_restart();
    Ok(())
}

#[cfg(target_os = "windows")]
pub use super::install_windows::{finish, prepare};

#[cfg(not(any(target_os = "macos", target_os = "windows")))]
pub fn prepare(_download: &Path, _work_dir: &Path) -> Result<(), String> {
    Err("updates are not supported on this system".to_string())
}

#[cfg(not(any(target_os = "macos", target_os = "windows")))]
pub fn finish(_app: &AppHandle) -> Result<(), String> {
    Err("updates are not supported on this system".to_string())
}
