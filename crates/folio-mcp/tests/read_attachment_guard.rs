mod common;

use common::fixtures::{fixture, png_1x1};
use common::{Folio, first_number};
use serde_json::json;

#[test]
fn only_attachments_on_the_page_can_be_read() {
    let mut f = fixture();
    let id = f.attach("a.txt", b"secret");
    let space = f.folio.home_space();
    let other = first_number(&f.folio.ok("create_page", json!({"space_id": space, "title": "Other"})));
    let reply = f.folio.refused("read_attachment", json!({"page_id": other, "attachment_id": id}));
    assert!(reply.contains("not on page"), "{reply}");
    assert!(f.refused(&"0".repeat(64)).contains("not on page"));
}

#[test]
fn ids_that_look_like_paths_are_refused() {
    let mut f = fixture();
    f.attach("a.txt", b"x");
    for bad in ["../../etc/passwd", "/etc/passwd", "a/b", "", "zz", "attachment:../x"] {
        let reply = f.refused(bad);
        assert!(reply.contains("attachment_id") || reply.contains("not on page"), "{bad}: {reply}");
    }
}

#[test]
fn attachment_link_form_is_accepted() {
    let mut f = fixture();
    let id = f.attach("a.txt", b"hello text");
    assert!(f.read(&format!("attachment:{id}#w=300&a=left"), json!({})).contains("hello text"));
}

#[test]
fn locked_page_is_readable() {
    let mut f = fixture();
    let id = f.attach("a.txt", b"hello");
    f.folio.ok("lock_page", json!({"node_id": f.page}));
    assert!(f.read(&id, json!({})).contains("hello"));
}

#[test]
fn trashed_page_is_refused() {
    let mut f = fixture();
    let id = f.attach("a.txt", b"hello");
    f.folio.ok("trash_node", json!({"node_id": f.page}));
    assert!(f.refused(&id).contains("not found"));
}

#[test]
fn a_file_node_can_be_read_by_node_id() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let node = first_number(&folio.ok("create_file", json!({"space_id": space, "name": "n.md", "content": "# Hi there\n"})));
    assert!(folio.ok("read_attachment", json!({"node_id": node})).contains("# Hi there"));
    let page = first_number(&folio.ok("create_page", json!({"space_id": space, "title": "P"})));
    assert!(folio.refused("read_attachment", json!({"node_id": page})).contains("not a file"));
    assert!(folio.refused("read_attachment", json!({})).contains("page_id"));
}

#[cfg(unix)]
#[test]
fn a_symlink_in_the_file_store_is_refused() {
    let mut f = fixture();
    let id = f.attach("a.txt", b"inside");
    let outside = f.folio.data_dir.join("outside.txt");
    std::fs::write(&outside, "outside the store").unwrap();
    let stored = f.folio.data_dir.join("files").join(format!("{id}.txt"));
    std::fs::remove_file(&stored).unwrap();
    std::os::unix::fs::symlink(&outside, &stored).unwrap();
    assert!(f.refused(&id).contains("not a regular file"));
}

#[test]
fn batch_returns_a_text_summary_for_images() {
    let mut f = fixture();
    let id = f.attach("dot.png", &png_1x1());
    let text = f.folio.ok("batch", json!({"calls": [{"tool": "read_attachment", "arguments": {"page_id": f.page, "attachment_id": id}}]}));
    assert!(text.contains("dot.png") && text.contains("not shown inside batch"), "{text}");
}
