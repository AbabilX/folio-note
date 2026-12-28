//! Folio Note is open source, so the addresses of the sign-in server are not in
//! the code. They come from the environment or from `.env` at the top of the
//! repo (see `.env.example`). Without them the app is built without a sign-in
//! and without sharing by link.
use std::path::Path;

const NAMES: [&str; 4] = ["FOLIO_ACCOUNT_SITE_URL", "FOLIO_ACCOUNT_API_URL", "FOLIO_ACCOUNT_CLIENT_ID", "FOLIO_SHARE_CDN_URL"];

fn from_file(text: &str, name: &str) -> Option<String> {
    let line = text.lines().find_map(|line| line.trim().strip_prefix(name)?.trim_start().strip_prefix('='))?;
    Some(line.trim().trim_matches(['"', '\'']).to_string())
}

fn main() {
    let env_file = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../.env");
    let text = std::fs::read_to_string(&env_file).unwrap_or_default();
    println!("cargo:rerun-if-changed={}", env_file.display());
    for name in NAMES {
        println!("cargo:rerun-if-env-changed={name}");
        let value = std::env::var(name).ok().or_else(|| from_file(&text, name)).unwrap_or_default();
        println!("cargo:rustc-env={name}={}", value.trim());
    }
}
