mod support;

use folio_share::{Content, Folder, Item, Problem, look};
use serde_json::{Value, json};
use support::shared_folder::{blocks, children, document, file, nothing_was_saved, page, save, save_content, serve};
use support::{CODE, Desk, file_block, hash_of, linked, quiet};

#[test]
fn a_shared_folder_is_saved_with_its_items_in_order() {
    let desk = Desk::new();
    serve(&desk, &document(&desk));
    let opened = look(&desk.api, CODE, &quiet()).unwrap();
    assert_eq!((opened.file_count(), opened.bytes()), (2, 11));
    let folder = save(&desk).unwrap();
    let (first, second) = (hash_of(b"first"), hash_of(b"second"));
    assert_eq!((folder.kind.as_str(), folder.title.as_str(), folder.icon.as_str()), ("folder", "Trip", format!("img:{first}").as_str()));
    let items = children(&desk, folder.id);
    let told: Vec<(&str, &str)> = items.iter().map(|node| (node.kind.as_str(), node.title.as_str())).collect();
    assert_eq!(told, [("page", "Plan"), ("file", "ticket.pdf"), ("page", "Notes")]);
    assert_eq!(items[1].attachment_id, Some(second));
    assert_eq!(blocks(&desk, items[0].id)[6]["attrs"]["id"], json!(first));
}

#[test]
fn links_between_items_point_at_the_new_pages_and_others_become_text() {
    let desk = Desk::new();
    serve(&desk, &document(&desk));
    let folder = save(&desk).unwrap();
    let items = children(&desk, folder.id);
    let (plan, notes) = (items[0].id, items[2].id);
    let marks = |id: i64, block: usize| blocks(&desk, id)[block]["content"][0]["marks"].clone();
    assert_eq!(marks(plan, 0)[1]["attrs"]["href"], format!("folio://page/{notes}"));
    assert_eq!(marks(notes, 0)[1]["attrs"]["href"], format!("folio://page/{plan}"));
    // A file, a lost file, no such item, no number.
    for block in 1..5 {
        assert_eq!(marks(plan, block), json!([{"type": "bold"}]), "{block}");
        assert_eq!(blocks(&desk, plan)[block]["content"][0]["text"], "see");
    }
    assert_eq!(marks(plan, 5)[1]["attrs"]["href"], "https://example.com");
}

#[test]
fn a_single_page_keeps_no_item_link() {
    let desk = Desk::new();
    serve(&desk, &json!({"kind": "folio", "format": 1, "page": {"doc": {"type": "doc", "content": [linked("folio://item/0")]}}}));
    let node = save(&desk).unwrap();
    assert_eq!(blocks(&desk, node.id)[0]["content"][0]["marks"], json!([{"type": "bold"}]));
}

#[test]
fn a_folder_that_is_not_right_is_damaged() {
    let desk = Desk::new();
    let changed = |edit: fn(&mut Value)| { let mut document = document(&desk); edit(&mut document); document };
    let cases = [
        changed(|d| d["format"] = json!(1)),
        changed(|d| d["folder"] = Value::Null),
        changed(|d| d["folder"]["items"] = json!([])),
        changed(|d| d["folder"]["items"] = json!(vec![d["folder"]["items"][1].clone(); 6])),
        changed(|d| d["folder"]["items"][0]["kind"] = json!("folder")),
        changed(|d| d["folder"]["items"][1]["file"] = json!("nowhere")),
        changed(|d| d["folder"]["items"][2]["page"]["doc"]["type"] = json!("table")),
        changed(|d| d["folder"]["items"][2]["page"] = Value::Null),
        changed(|d| (0..2).for_each(|i| { let mut big = d["attachments"]["a"].clone(); big["size"] = json!(13 * 1024 * 1024); d["attachments"][format!("f{i}")] = big })),
    ];
    for document in cases {
        serve(&desk, &document);
        assert_eq!(look(&desk.api, CODE, &quiet()).map(|_| ()), Err(Problem::Damaged), "{document}");
    }
    serve(&desk, &changed(|d| d["format"] = json!(3)));
    assert_eq!(look(&desk.api, CODE, &quiet()).map(|_| ()), Err(Problem::NewerFormat));
}

#[test]
fn files_of_exactly_25_mb_are_looked_at() {
    let desk = Desk::new();
    let mut fits = document(&desk);
    fits["attachments"]["a"]["size"] = json!(25 * 1024 * 1024 - 6);
    serve(&desk, &fits);
    assert_eq!(look(&desk.api, CODE, &quiet()).unwrap().bytes(), 25 * 1024 * 1024);
}

#[test]
fn a_damaged_second_item_leaves_nothing() {
    let desk = Desk::new();
    serve(&desk, &document(&desk));
    desk.server.change(|script| drop(script.files.insert("/docs/b.pdf".into(), b"other!".to_vec())));
    assert_eq!(save(&desk).map(|_| ()), Err(Problem::Damaged));
    nothing_was_saved(&desk);
    let mut large = document(&desk);
    large["folder"]["items"][2] = page("big", vec![json!({"type": "paragraph", "content": [{"type": "text", "text": "a".repeat(6 * 1024 * 1024)}]})]);
    serve(&desk, &large);
    assert_eq!(save(&desk).map(|_| ()), Err(Problem::NotSaved));
    nothing_was_saved(&desk);
}

#[test]
fn what_the_web_page_hands_back_is_checked_again() {
    let desk = Desk::new();
    serve(&desk, &document(&desk));
    let folder_of = |count: usize| move |content: &mut Content| *content = Content::Folder(Folder { icon: String::new(), items: vec![Item::File { title: "a".into(), icon: String::new(), file: "a".into() }; count] });
    assert_eq!(save_content(&desk, folder_of(6)).map(|_| ()), Err(Problem::TooManyItems));
    assert_eq!(save_content(&desk, folder_of(0)).map(|_| ()), Err(Problem::FolderEmpty));
    nothing_was_saved(&desk);
    // A page that was looked at cannot come back as a folder, with its larger limit.
    serve(&desk, &json!({"kind": "folio", "format": 1, "page": {"doc": {"type": "doc"}}}));
    assert_eq!(save_content(&desk, folder_of(1)).map(|_| ()), Err(Problem::InvalidDocument));
    nothing_was_saved(&desk);
}

#[test]
fn a_file_item_that_rust_never_saw_is_left_out() {
    let desk = Desk::new();
    serve(&desk, &document(&desk));
    let folder = save_content(&desk, |content| {
        let Content::Folder(folder) = content else { unreachable!() };
        folder.items = vec![Item::File { title: "x".into(), icon: String::new(), file: hash_of(b"mine") }];
    })
    .unwrap();
    assert!(children(&desk, folder.id).is_empty());
}

#[test]
fn a_lost_file_item_stays_lost_when_a_file_is_called_missing() {
    let desk = Desk::new();
    let mut hostile = document(&desk);
    hostile["attachments"]["missing"] = hostile["attachments"]["a"].clone();
    hostile["folder"]["items"] = json!([page("p", vec![file_block("missing")]), file("lost", "missing")]);
    serve(&desk, &hostile);
    let folder = save(&desk).unwrap();
    assert_eq!(children(&desk, folder.id).len(), 1);
}

#[test]
fn a_page_in_a_folder_as_deep_as_allowed_is_read_and_one_deeper_is_not() {
    let desk = Desk::new();
    let nested = |quotes: usize| (0..quotes).fold(json!({"type": "paragraph"}), |inside, _| json!({"type": "blockquote", "content": [inside]}));
    let mut deep = document(&desk);
    // 7 levels lie above the first block, and each quote adds 2.
    deep["folder"]["items"] = json!([page("deep", vec![nested(96)])]);
    serve(&desk, &deep);
    assert!(save(&desk).is_ok());
    deep["folder"]["items"] = json!([page("deep", vec![nested(97)])]);
    serve(&desk, &deep);
    assert_eq!(look(&desk.api, CODE, &quiet()).map(|_| ()), Err(Problem::Damaged));
}
