mod common;

use common::{Cairn, first_number};
use serde_json::json;

fn page(cairn: &mut Cairn) -> i64 {
    let space = cairn.home_space();
    first_number(&cairn.ok("create_page", json!({"space_id": space, "title": "P"})))
}

#[test]
fn refuses_files_inside_hidden_folders() {
    let mut cairn = Cairn::started();
    let page = page(&mut cairn);
    let hidden = cairn.data_dir.join(".ssh");
    std::fs::create_dir_all(&hidden).unwrap();
    std::fs::write(hidden.join("config"), b"secret").unwrap();
    let path = hidden.join("config");
    assert!(cairn.refused("attach_file", json!({"page_id": page, "path": path})).contains("private"));
}

#[test]
fn refuses_key_and_secret_files() {
    let mut cairn = Cairn::started();
    let page = page(&mut cairn);
    for name in ["id_rsa", "id_ed25519.pub", "server.pem", "api.key", ".env", "vault.kdbx", "cert.p12"] {
        let path = cairn.data_dir.join(name);
        std::fs::write(&path, b"secret").unwrap();
        let reply = cairn.refused("attach_file", json!({"page_id": page, "path": path}));
        assert!(reply.contains("private"), "{name}: {reply}");
    }
}

#[test]
fn refuses_a_link_that_points_at_a_hidden_file() {
    let mut cairn = Cairn::started();
    let page = page(&mut cairn);
    let hidden = cairn.data_dir.join(".aws");
    std::fs::create_dir_all(&hidden).unwrap();
    std::fs::write(hidden.join("credentials"), b"secret").unwrap();
    let link = cairn.data_dir.join("notes.txt");
    std::os::unix::fs::symlink(hidden.join("credentials"), &link).unwrap();
    assert!(cairn.refused("attach_file", json!({"page_id": page, "path": link})).contains("private"));
}

#[test]
fn still_attaches_normal_files() {
    let mut cairn = Cairn::started();
    let page = page(&mut cairn);
    let path = cairn.data_dir.join("report.pdf");
    std::fs::write(&path, b"%PDF-1.4").unwrap();
    assert!(cairn.ok("attach_file", json!({"page_id": page, "path": path})).contains("Attached report.pdf"));
}
