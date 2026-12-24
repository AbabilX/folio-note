mod common;

use common::databases::{row, tracker};
use common::{Folio, first_number};
use serde_json::json;

fn tree(folio: &mut Folio) -> String {
    let space = folio.home_space();
    folio.ok("list_tree", json!({"space_id": space}))
}

#[test]
fn list_tree_and_read_page_mark_a_database_with_its_row_count() {
    let mut folio = Folio::started();
    let database = tracker(&mut folio);
    let empty = "database, 0 rows, use read_database";
    assert!(tree(&mut folio).contains(&format!("[page {database}] Tracker ({empty})")));
    let first = row(&mut folio, database, "One", json!({}));
    let one = "(database, 1 row, use read_database)";
    assert!(tree(&mut folio).contains(&format!("Tracker {one}")));
    row(&mut folio, database, "Two", json!({}));
    let two = "database, 2 rows, use read_database";
    assert!(tree(&mut folio).contains(&format!("Tracker ({two})")));
    let page = folio.ok("read_page", json!({"page_id": database}));
    assert!(page.lines().nth(1).unwrap().contains(two), "{page}");
    folio.ok("trash_node", json!({"node_id": first}));
    assert!(tree(&mut folio).contains(&format!("Tracker {one}")));
}

#[test]
fn a_normal_page_is_not_marked() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let page = first_number(&folio.ok("create_page", json!({"space_id": space, "title": "Notes", "markdown": "text"})));
    assert!(!tree(&mut folio).contains("database"));
    assert!(!folio.ok("read_page", json!({"page_id": page})).contains("database"));
}
