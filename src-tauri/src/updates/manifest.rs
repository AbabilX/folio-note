use serde::{Deserialize, Serialize};
use std::collections::HashMap;

pub const RELEASE_URL: &str = "https://assetsbox.ababilx.com/folio-note";

#[derive(Deserialize)]
pub struct Manifest {
    pub version: String,
    #[serde(default)]
    pub notes: String,
    pub platforms: HashMap<String, PlatformEntry>,
}

#[derive(Deserialize)]
pub struct PlatformEntry {
    pub url_archive: Option<String>,
    pub sha256_archive: Option<String>,
    pub url_dmg: Option<String>,
    pub url_installer: Option<String>,
    pub sha256_installer: Option<String>,
    #[serde(default)]
    pub size: u64,
}

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct AvailableUpdate {
    pub version: String,
    pub notes: String,
    pub download_url: String,
    pub manual_download_url: String,
    pub sha256: String,
    pub download_size: u64,
}

fn version_numbers(version: &str) -> Option<Vec<u64>> {
    version.split('.').map(|part| part.parse().ok()).collect()
}

pub fn is_newer(current: &str, candidate: &str) -> bool {
    match (version_numbers(current), version_numbers(candidate)) {
        (Some(current), Some(candidate)) => candidate > current,
        _ => false,
    }
}

fn is_plain_version(version: &str) -> bool {
    version_numbers(version).is_some_and(|numbers| numbers.len() == 3)
}

fn is_safe_file_name(name: &str) -> bool {
    let first_is_plain = name.chars().next().is_some_and(|c| c.is_ascii_alphanumeric());
    first_is_plain && !name.contains("..") && name.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '_' | '-'))
}

pub fn release_file_url(version: &str, url_or_name: &str, endings: &[&str]) -> Option<String> {
    let name = url_or_name.rsplit('/').next()?;
    let allowed = is_plain_version(version) && is_safe_file_name(name) && endings.iter().any(|ending| name.ends_with(ending));
    allowed.then(|| format!("{RELEASE_URL}/v{version}/{name}"))
}

fn is_sha256(text: &str) -> bool {
    text.len() == 64 && text.chars().all(|c| c.is_ascii_digit() || ('a'..='f').contains(&c))
}

fn file_url(version: &str, url: Option<&String>, endings: &[&str]) -> Result<String, String> {
    url.and_then(|url| release_file_url(version, url, endings))
        .ok_or_else(|| "the update manifest names an unexpected file".to_string())
}

pub fn pick_update(manifest: &Manifest, current: &str, platform: &str) -> Result<Option<AvailableUpdate>, String> {
    let Some(entry) = manifest.platforms.get(platform) else {
        return Ok(None);
    };
    if !is_newer(current, &manifest.version) {
        return Ok(None);
    }
    let version = manifest.version.as_str();
    let is_windows = platform.starts_with("windows");
    let sha256 = if is_windows { &entry.sha256_installer } else { &entry.sha256_archive };
    let sha256 = sha256.clone().filter(|sha| is_sha256(sha)).ok_or("the update manifest has no valid checksum")?;
    let (download_url, manual_download_url, download_size) = if is_windows {
        let installer = file_url(version, entry.url_installer.as_ref(), &[".exe"])?;
        (installer.clone(), installer, entry.size)
    } else {
        let archive = file_url(version, entry.url_archive.as_ref(), &[".zip", ".tar.gz"])?;
        (archive, file_url(version, entry.url_dmg.as_ref(), &[".dmg"])?, 0)
    };
    Ok(Some(AvailableUpdate {
        version: manifest.version.clone(),
        notes: manifest.notes.clone(),
        download_url,
        manual_download_url,
        sha256,
        download_size,
    }))
}

#[cfg(test)]
#[path = "manifest_tests.rs"]
mod tests;
