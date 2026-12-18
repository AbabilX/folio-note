use super::OwnerCheck;
use super::device_owner::ask_device_owner;
use crate::commands::{Db, lock};
use folio_store::{LockStatus, PinCheck, now_millis};
use tauri::{AppHandle, Manager, State};

const PASSED: PinCheck = PinCheck { ok: true, locked_until: 0 };

#[tauri::command]
pub fn lock_status(db: State<Db>) -> Result<LockStatus, String> {
    lock(&db)?.lock_status(now_millis())
}

async fn off_main_thread<T: Send + 'static>(
    app: AppHandle,
    work: impl FnOnce(&AppHandle) -> Result<T, String> + Send + 'static,
) -> Result<T, String> {
    tauri::async_runtime::spawn_blocking(move || work(&app))
        .await
        .map_err(|error| error.to_string())?
}

#[tauri::command]
pub async fn verify_pin(app: AppHandle, pin: String) -> Result<PinCheck, String> {
    off_main_thread(app, move |app| lock(&app.state::<Db>())?.verify_pin(&pin, now_millis())).await
}

#[tauri::command]
pub async fn set_pin(app: AppHandle, old_pin: Option<String>, new_pin: String) -> Result<PinCheck, String> {
    off_main_thread(app, move |app| {
        let db = app.state::<Db>();
        let store = lock(&db)?;
        if old_pin.is_none() && store.lock_status(now_millis())?.enabled && app.state::<OwnerCheck>().take_fresh() {
            store.replace_pin_without_old(&new_pin)?;
            return Ok(PASSED);
        }
        store.set_pin(old_pin.as_deref(), &new_pin, now_millis())
    })
    .await
}

#[tauri::command]
pub async fn disable_lock(app: AppHandle, pin: Option<String>) -> Result<PinCheck, String> {
    off_main_thread(app, move |app| {
        let db = app.state::<Db>();
        let store = lock(&db)?;
        match pin {
            Some(pin) => store.disable_lock(&pin, now_millis()),
            None if app.state::<OwnerCheck>().take_fresh() => store.remove_lock().map(|_| PASSED),
            None => Err("type your PIN first".to_string()),
        }
    })
    .await
}

#[tauri::command]
pub async fn unlock_with_device_owner(db: State<'_, Db>, owner: State<'_, OwnerCheck>) -> Result<bool, String> {
    let passed = tauri::async_runtime::spawn_blocking(ask_device_owner)
        .await
        .map_err(|error| error.to_string())??;
    if passed {
        lock(&db)?.clear_failed_attempts()?;
        owner.remember();
    }
    Ok(passed)
}
