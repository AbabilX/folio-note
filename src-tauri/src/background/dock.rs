use super::rules::DockPolicy;
use tauri::AppHandle;

#[cfg(target_os = "macos")]
pub fn apply_dock(app: &AppHandle, policy: DockPolicy) {
    let wanted = match policy {
        DockPolicy::Regular => tauri::ActivationPolicy::Regular,
        DockPolicy::Accessory => tauri::ActivationPolicy::Accessory,
    };
    let _ = app.set_activation_policy(wanted);
}

#[cfg(not(target_os = "macos"))]
pub fn apply_dock(_app: &AppHandle, _policy: DockPolicy) {}
