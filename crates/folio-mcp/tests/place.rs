mod common;

use common::{Folio, first_number};
use serde_json::json;

#[test]
fn read_page_and_outline_say_where_the_page_sits_in_the_tree() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let top = first_number(&folio.ok("create_page", json!({"space_id": space, "title": "Bhai", "markdown": "a"})));
    let deep = first_number(&folio.ok("create_page", json!({"space_id": space, "parent_id": top, "title": "Deep", "markdown": ""})));
    folio.ok("create_page", json!({"space_id": space, "parent_id": deep, "title": "Kid", "markdown": ""}));

    let read = folio.ok("read_page", json!({"page_id": deep}));
    assert!(read.contains("path Bhai › Deep"), "{read}");
    assert!(read.contains("depth 2 of 8"), "{read}");
    assert!(read.contains("1 child item"), "{read}");

    let outline = folio.ok("page_outline", json!({"page_id": deep}));
    assert!(outline.contains("path Bhai › Deep"), "{outline}");
}
