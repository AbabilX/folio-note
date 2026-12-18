use super::manifest::{AvailableUpdate, Manifest, RELEASE_URL, pick_update};
use super::{checksum, fetch, install, platform};
use serde::Serialize;
use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{AppHandle, Emitter};

static INSTALLING: AtomicBool = AtomicBool::new(false);
static READY: AtomicBool = AtomicBool::new(false);

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateCheck {
    current_version: String,
    platform: Option<String>,
    update: Option<AvailableUpdate>,
}

#[derive(Clone, Serialize)]
struct DownloadProgress {
    downloaded: u64,
    total: u64,
}

fn find_update(current: &str) -> Result<Option<AvailableUpdate>, String> {
    let Some(platform) = platform::platform_key() else {
        return Ok(None);
    };
    let Some(text) = fetch::fetch_text(&format!("{RELEASE_URL}/latest.json"))? else {
        return Ok(None);
    };
    let manifest: Manifest = serde_json::from_str(&text).map_err(|_| "the update manifest is not valid".to_string())?;
    pick_update(&manifest, current, platform)
}

#[tauri::command]
pub async fn check_for_update(app: AppHandle) -> Result<UpdateCheck, String> {
    let current_version = app.package_info().version.to_string();
    let lookup = current_version.clone();
    let update = tauri::async_runtime::spawn_blocking(move || find_update(&lookup))
        .await
        .map_err(|error| error.to_string())??;
    Ok(UpdateCheck { current_version, platform: platform::platform_key().map(String::from), update })
}

fn download_and_install(app: &AppHandle, current: &str) -> Result<(), String> {
    let update = find_update(current)?.ok_or("Folio Note is already up to date")?;
    let work_dir = std::env::temp_dir().join(format!("folio-note-update-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&work_dir);
    std::fs::create_dir_all(&work_dir).map_err(|error| error.to_string())?;
    let download = work_dir.join(platform::download_file_name(&update.download_url));
    let total = update.download_size;
    fetch::download_file(&update.download_url, &download, |downloaded| {
        let _ = app.emit("update-progress", DownloadProgress { downloaded, total });
    })?;
    if checksum::sha256_of_file(&download)? != update.sha256 {
        let _ = std::fs::remove_dir_all(&work_dir);
        return Err("the download did not match its checksum, nothing was installed".to_string());
    }
    install::prepare(&download, &work_dir)
}

#[tauri::command]
pub async fn install_update(app: AppHandle) -> Result<(), String> {
    if READY.load(Ordering::SeqCst) {
        return Ok(());
    }
    if INSTALLING.swap(true, Ordering::SeqCst) {
        return Err("an update is already being installed".to_string());
    }
    let current = app.package_info().version.to_string();
    let worker_app = app.clone();
    let result = tauri::async_runtime::spawn_blocking(move || download_and_install(&worker_app, &current))
        .await
        .map_err(|error| error.to_string())
        .and_then(|inner| inner);
    INSTALLING.store(false, Ordering::SeqCst);
    result?;
    READY.store(true, Ordering::SeqCst);
    Ok(())
}

#[tauri::command]
pub fn restart_to_update(app: AppHandle) -> Result<(), String> {
    if !READY.load(Ordering::SeqCst) {
        return Err("no update is ready".to_string());
    }
    install::finish(&app)
}
