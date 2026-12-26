mod common;

use common::{Folio, first_number};
use serde_json::json;

fn page(folio: &mut Folio) -> i64 {
    let space = folio.home_space();
    first_number(&folio.ok("create_page", json!({"space_id": space, "title": "P"})))
}

#[test]
fn refuses_files_inside_hidden_folders() {
    let mut folio = Folio::started();
    let page = page(&mut folio);
    let hidden = folio.data_dir.join(".ssh");
    std::fs::create_dir_all(&hidden).unwrap();
    std::fs::write(hidden.join("config"), b"secret").unwrap();
    let path = hidden.join("config");
    assert!(folio.refused("attach_file", json!({"page_id": page, "path": path})).contains("private"));
}

#[test]
fn refuses_key_and_secret_files() {
    let mut folio = Folio::started();
    let page = page(&mut folio);
    for name in ["id_rsa", "id_ed25519.pub", "server.pem", "api.key", ".env", "vault.kdbx", "cert.p12"] {
        let path = folio.data_dir.join(name);
        std::fs::write(&path, b"secret").unwrap();
        let reply = folio.refused("attach_file", json!({"page_id": page, "path": path}));
        assert!(reply.contains("private"), "{name}: {reply}");
    }
}

#[test]
fn never_gives_the_saved_sign_in_to_an_agent() {
    let mut folio = Folio::started();
    let page = page(&mut folio);
    let saved = folio.data_dir.join("account.key");
    let half_saved = folio.data_dir.join("partial-account.key");
    let link = folio.data_dir.join("harmless.txt");
    std::fs::write(&saved, b"secret-token").unwrap();
    std::fs::write(&half_saved, b"secret-token").unwrap();
    std::os::unix::fs::symlink(&saved, &link).unwrap();
    for path in [saved, half_saved, link, folio.data_dir.join("files/../account.key")] {
        let reply = folio.refused("attach_file", json!({"page_id": page, "path": path}));
        assert!(reply.contains("private") && !reply.contains("secret-token"), "{reply}");
    }
}

#[test]
fn refuses_a_link_that_points_at_a_hidden_file() {
    let mut folio = Folio::started();
    let page = page(&mut folio);
    let hidden = folio.data_dir.join(".aws");
    std::fs::create_dir_all(&hidden).unwrap();
    std::fs::write(hidden.join("credentials"), b"secret").unwrap();
    let link = folio.data_dir.join("notes.txt");
    std::os::unix::fs::symlink(hidden.join("credentials"), &link).unwrap();
    assert!(folio.refused("attach_file", json!({"page_id": page, "path": link})).contains("private"));
}

#[test]
fn still_attaches_normal_files() {
    let mut folio = Folio::started();
    let page = page(&mut folio);
    let path = folio.data_dir.join("report.pdf");
    std::fs::write(&path, b"%PDF-1.4").unwrap();
    assert!(folio.ok("attach_file", json!({"page_id": page, "path": path})).contains("Attached report.pdf"));
}
