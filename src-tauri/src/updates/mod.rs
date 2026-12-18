#[cfg(any(target_os = "macos", test))]
mod app_bundle;
mod checksum;
pub mod commands;
mod fetch;
mod fetch_failure;
mod install;
#[cfg(target_os = "macos")]
mod install_mac;
#[cfg(target_os = "windows")]
mod install_windows;
mod manifest;
mod platform;
mod version;
