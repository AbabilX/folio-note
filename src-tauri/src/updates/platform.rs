pub fn platform_key() -> Option<&'static str> {
    if cfg!(all(target_os = "macos", target_arch = "aarch64")) {
        Some("darwin-aarch64")
    } else if cfg!(all(target_os = "macos", target_arch = "x86_64")) {
        Some("darwin-x86_64")
    } else if cfg!(all(target_os = "windows", target_arch = "x86_64")) {
        Some("windows-x86_64")
    } else {
        None
    }
}

pub fn download_file_name(download_url: &str) -> &'static str {
    if download_url.ends_with(".exe") {
        "folio-note-setup.exe"
    } else if download_url.ends_with(".tar.gz") {
        "folio-note.tar.gz"
    } else {
        "folio-note.zip"
    }
}
