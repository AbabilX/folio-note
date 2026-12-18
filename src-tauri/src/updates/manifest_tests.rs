use super::{Manifest, is_newer, pick_update, release_file_url};

const SHA: &str = "abababababababababababababababababababababababababababababababab";

fn manifest(version: &str) -> Manifest {
    let text = format!(
        r#"{{"version":"{version}","notes":"Faster","pub_date":"d","platforms":{{
        "darwin-aarch64":{{"url_archive":"https://assetsbox.ababilx.com/folio-note/v{version}/a.app.zip","sha256_archive":"{SHA}","url_dmg":"https://assetsbox.ababilx.com/folio-note/v{version}/a.dmg","size":10}},
        "windows-x86_64":{{"url_installer":"https://assetsbox.ababilx.com/folio-note/v{version}/a-setup.exe","sha256_installer":"{SHA}","size":7}}}}}}"#
    );
    serde_json::from_str(&text).unwrap()
}

#[test]
fn compares_versions_by_number() {
    assert!(is_newer("0.1.0", "0.2.0"));
    assert!(is_newer("0.9.0", "0.10.0"));
    assert!(!is_newer("0.2.0", "0.2.0"));
    assert!(!is_newer("0.3.0", "0.2.9"));
    assert!(!is_newer("0.1.0", "garbage"));
}

#[test]
fn rebuilds_every_url_from_the_file_name() {
    let ours = "https://assetsbox.ababilx.com/folio-note/v0.2.0/a.app.zip";
    assert_eq!(release_file_url("0.2.0", "a.app.zip", &[".zip"]).as_deref(), Some(ours));
    assert_eq!(release_file_url("0.2.0", "https://evil.example/x/a.app.zip", &[".zip"]).as_deref(), Some(ours));
    assert!(release_file_url("0.2.0", "a.app.tar.gz", &[".zip", ".tar.gz"]).is_some());
}

#[test]
fn refuses_odd_names_endings_and_versions() {
    assert!(release_file_url("0.2.0", "a.rar", &[".zip"]).is_none());
    assert!(release_file_url("0.2.0", "..zip", &[".zip"]).is_none());
    assert!(release_file_url("0.2.0", "a b.zip", &[".zip"]).is_none());
    assert!(release_file_url("0.2.0", "a.zip?x=1", &[".zip"]).is_none());
    assert!(release_file_url("0.2.0/../x", "a.zip", &[".zip"]).is_none());
    assert!(release_file_url("0.2.0", "", &[".zip"]).is_none());
}

#[test]
fn picks_the_mac_archive_when_newer() {
    let update = pick_update(&manifest("0.2.0"), "0.1.0", "darwin-aarch64").unwrap().unwrap();
    assert_eq!(update.version, "0.2.0");
    assert_eq!(update.notes, "Faster");
    assert!(update.download_url.ends_with("a.app.zip"));
    assert!(update.manual_download_url.ends_with("a.dmg"));
    assert_eq!(update.download_size, 0);
}

#[test]
fn picks_the_windows_installer() {
    let update = pick_update(&manifest("0.2.0"), "0.1.0", "windows-x86_64").unwrap().unwrap();
    assert!(update.download_url.ends_with("a-setup.exe"));
    assert_eq!(update.manual_download_url, update.download_url);
    assert_eq!(update.download_size, 7);
}

#[test]
fn no_update_when_same_version_or_no_build_for_this_computer() {
    assert!(pick_update(&manifest("0.2.0"), "0.2.0", "darwin-aarch64").unwrap().is_none());
    assert!(pick_update(&manifest("0.2.0"), "0.1.0", "darwin-x86_64").unwrap().is_none());
}

#[test]
fn refuses_a_bad_file_name_or_bad_checksum() {
    let mut bad_name = manifest("0.2.0");
    bad_name.platforms.get_mut("darwin-aarch64").unwrap().url_archive = Some("a.pkg".into());
    assert!(pick_update(&bad_name, "0.1.0", "darwin-aarch64").is_err());
    let mut bad_sha = manifest("0.2.0");
    bad_sha.platforms.get_mut("darwin-aarch64").unwrap().sha256_archive = Some("nope".into());
    assert!(pick_update(&bad_sha, "0.1.0", "darwin-aarch64").is_err());
}
