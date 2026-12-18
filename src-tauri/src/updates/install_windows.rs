use std::os::windows::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::Mutex;
use tauri::AppHandle;

const DETACHED_PROCESS: u32 = 0x0000_0008;
static READY_INSTALLER: Mutex<Option<PathBuf>> = Mutex::new(None);

pub fn prepare(installer: &Path, _work_dir: &Path) -> Result<(), String> {
    let mut ready = READY_INSTALLER.lock().map_err(|_| "update state is busy".to_string())?;
    *ready = Some(installer.to_path_buf());
    Ok(())
}

pub fn finish(app: &AppHandle) -> Result<(), String> {
    let installer = READY_INSTALLER
        .lock()
        .map_err(|_| "update state is busy".to_string())?
        .clone()
        .ok_or("no update is ready")?;
    Command::new(installer)
        .args(["/S", "/R"])
        .creation_flags(DETACHED_PROCESS)
        .spawn()
        .map_err(|_| "could not start the installer".to_string())?;
    app.exit(0);
    Ok(())
}
