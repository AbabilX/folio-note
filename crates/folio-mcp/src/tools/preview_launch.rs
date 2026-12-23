//! Makes sure Folio Note is running so a queued preview pops up.
//! Only macOS has a clean way (Launch Services by bundle id); elsewhere the
//! preview simply waits until the user opens the app.

#[cfg(target_os = "macos")]
const BUNDLE_ID: &str = "com.lazyhumans.folionote";

#[cfg(target_os = "macos")]
fn quiet(command: &mut std::process::Command) -> &mut std::process::Command {
    use std::process::Stdio;
    command.stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::null())
}

#[cfg(target_os = "macos")]
fn is_running() -> bool {
    let query = format!("bundleid={BUNDLE_ID}");
    quiet(std::process::Command::new("/usr/bin/lsappinfo").args(["find", &query]))
        .output()
        .map(|out| out.status.success() && !String::from_utf8_lossy(&out.stdout).trim().is_empty())
        .unwrap_or(false)
}

/// True when the app is open (or was just started, hidden, in the background).
#[cfg(target_os = "macos")]
pub fn bring_up_app() -> bool {
    if is_running() {
        return true;
    }
    // -g: do not steal focus; --hidden: start without the main window, only the preview shows.
    quiet(std::process::Command::new("/usr/bin/open").args(["-g", "-b", BUNDLE_ID, "--args", "--hidden"]))
        .status()
        .map(|status| status.success())
        .unwrap_or(false)
}

#[cfg(not(target_os = "macos"))]
pub fn bring_up_app() -> bool {
    false
}
