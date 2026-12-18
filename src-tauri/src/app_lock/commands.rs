use super::OwnerCheck;
use super::device_owner::ask_device_owner;
use crate::commands::{Db, lock};
use folio_store::{LockStatus, PinCheck, now_millis};
use tauri::State;

const PASSED: PinCheck = PinCheck { ok: true, locked_until: 0 };

#[tauri::command]
pub fn lock_status(db: State<Db>) -> Result<LockStatus, String> {
    lock(&db)?.lock_status(now_millis())
}

#[tauri::command]
pub fn verify_pin(db: State<Db>, pin: String) -> Result<PinCheck, String> {
    lock(&db)?.verify_pin(&pin, now_millis())
}

#[tauri::command]
pub fn set_pin(db: State<Db>, owner: State<OwnerCheck>, old_pin: Option<String>, new_pin: String) -> Result<PinCheck, String> {
    let store = lock(&db)?;
    if old_pin.is_none() && store.lock_status(now_millis())?.enabled && owner.take_fresh() {
        store.replace_pin_without_old(&new_pin)?;
        return Ok(PASSED);
    }
    store.set_pin(old_pin.as_deref(), &new_pin, now_millis())
}

#[tauri::command]
pub fn disable_lock(db: State<Db>, owner: State<OwnerCheck>, pin: Option<String>) -> Result<PinCheck, String> {
    let store = lock(&db)?;
    match pin {
        Some(pin) => store.disable_lock(&pin, now_millis()),
        None if owner.take_fresh() => store.remove_lock().map(|_| PASSED),
        None => Err("type your PIN first".to_string()),
    }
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
