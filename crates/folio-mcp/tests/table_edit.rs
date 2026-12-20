mod common;

use common::{Folio, first_number};
use serde_json::json;

const TABLE: &str = "Intro\n\n| Name | Qty |\n| --- | --- |\n| apple | 3 |\n| pear | 5 |";

fn page_with(folio: &mut Folio, markdown: &str) -> i64 {
    let space = folio.home_space();
    first_number(&folio.ok("create_page", json!({"space_id": space, "title": "T", "markdown": markdown})))
}

fn body(folio: &mut Folio, page: i64) -> String {
    let text = folio.ok("read_page", json!({"page_id": page, "numbered": false}));
    text.splitn(3, '\n').nth(2).unwrap_or("").trim_start_matches('\n').to_string()
}

#[test]
fn add_row_at_the_end_or_after_a_row() {
    let mut folio = Folio::started();
    let page = page_with(&mut folio, TABLE);
    folio.ok("add_table_row", json!({"page_id": page, "table_index": 1, "cells": ["fig", "**9**"]}));
    assert!(body(&mut folio, page).ends_with("| pear | 5 |\n| fig | **9** |\n"));
    folio.ok("add_table_row", json!({"page_id": page, "table_index": 1, "after_row": 1, "cells": ["kiwi"]}));
    assert!(body(&mut folio, page).contains("| --- | --- |\n| kiwi |  |\n| apple | 3 |"));
    folio.ok("add_table_row", json!({"page_id": page, "table_index": 1}));
    assert!(body(&mut folio, page).ends_with("| fig | **9** |\n|  |  |\n"));
}

#[test]
fn add_row_refuses_bad_input() {
    let mut folio = Folio::started();
    let page = page_with(&mut folio, TABLE);
    let before = body(&mut folio, page);
    folio.refused("add_table_row", json!({"page_id": page, "table_index": 1, "cells": ["a", "b", "c"]}));
    folio.refused("add_table_row", json!({"page_id": page, "table_index": 1, "cells": ["a\nb"]}));
    folio.refused("add_table_row", json!({"page_id": page, "table_index": 1, "cells": [1]}));
    folio.refused("add_table_row", json!({"page_id": page, "table_index": 1, "cells": "a"}));
    folio.refused("add_table_row", json!({"page_id": page, "table_index": 1, "after_row": 0}));
    folio.refused("add_table_row", json!({"page_id": page, "table_index": 1, "after_row": 4}));
    folio.refused("add_table_row", json!({"page_id": page, "table_index": 2}));
    folio.refused("add_table_row", json!({"page_id": page, "table_index": 0}));
    folio.refused("add_table_row", json!({"page_id": 9999, "table_index": 1}));
    assert_eq!(body(&mut folio, page), before);
}

#[test]
fn delete_row_keeps_the_header() {
    let mut folio = Folio::started();
    let page = page_with(&mut folio, TABLE);
    folio.ok("delete_table_row", json!({"page_id": page, "table_index": 1, "row": 2}));
    assert!(body(&mut folio, page).ends_with("| --- | --- |\n| pear | 5 |\n"));
    assert!(folio.refused("delete_table_row", json!({"page_id": page, "table_index": 1, "row": 1})).contains("header"));
    folio.refused("delete_table_row", json!({"page_id": page, "table_index": 1, "row": 3}));
    folio.ok("delete_table_row", json!({"page_id": page, "table_index": 1, "row": 2}));
    assert!(body(&mut folio, page).ends_with("| Name | Qty |\n| --- | --- |\n"));
}

#[test]
fn add_column_with_header_and_cells() {
    let mut folio = Folio::started();
    let page = page_with(&mut folio, TABLE);
    folio.ok("add_table_column", json!({"page_id": page, "table_index": 1, "header": "Price", "cells": ["one", "two"]}));
    assert!(body(&mut folio, page).ends_with("| Name | Qty | Price |\n| --- | --- | --- |\n| apple | 3 | one |\n| pear | 5 | two |\n"));
    folio.ok("add_table_column", json!({"page_id": page, "table_index": 1, "header": "Id", "after_column": 0}));
    assert!(body(&mut folio, page).contains("| Id | Name | Qty | Price |\n| --- | --- | --- | --- |\n|  | apple |"));
    folio.ok("add_table_column", json!({"page_id": page, "table_index": 1, "header": "Mid", "after_column": 2}));
    assert!(body(&mut folio, page).contains("| Id | Name | Mid | Qty | Price |"));
}

#[test]
fn add_column_refuses_bad_input() {
    let mut folio = Folio::started();
    let page = page_with(&mut folio, TABLE);
    let before = body(&mut folio, page);
    folio.refused("add_table_column", json!({"page_id": page, "table_index": 1}));
    folio.refused("add_table_column", json!({"page_id": page, "table_index": 1, "header": "a\nb"}));
    folio.refused("add_table_column", json!({"page_id": page, "table_index": 1, "header": "H", "cells": ["1", "2", "3"]}));
    folio.refused("add_table_column", json!({"page_id": page, "table_index": 1, "header": "H", "after_column": 3}));
    folio.refused("add_table_column", json!({"page_id": page, "table_index": 1, "header": "H", "after_column": -1}));
    assert_eq!(body(&mut folio, page), before);
}

#[test]
fn delete_column_but_never_the_last() {
    let mut folio = Folio::started();
    let page = page_with(&mut folio, TABLE);
    folio.ok("delete_table_column", json!({"page_id": page, "table_index": 1, "column": 1}));
    assert!(body(&mut folio, page).ends_with("| Qty |\n| --- |\n| 3 |\n| 5 |\n"));
    assert!(folio.refused("delete_table_column", json!({"page_id": page, "table_index": 1, "column": 1})).contains("only column"));
    folio.refused("delete_table_column", json!({"page_id": page, "table_index": 1, "column": 2}));
}

#[test]
fn table_edits_respect_revision_and_locks() {
    let mut folio = Folio::started();
    let page = page_with(&mut folio, TABLE);
    let stale = folio.refused("add_table_row", json!({"page_id": page, "table_index": 1, "if_revision": "nope"}));
    assert!(stale.contains("changed since you read it"), "{stale}");
    folio.store().set_locked(page, true).unwrap();
    for (tool, extra) in [("add_table_row", json!({})), ("delete_table_row", json!({"row": 2})), ("add_table_column", json!({"header": "H"})), ("delete_table_column", json!({"column": 1}))] {
        let mut arguments = json!({"page_id": page, "table_index": 1});
        arguments.as_object_mut().unwrap().extend(extra.as_object().unwrap().clone());
        assert!(folio.refused(tool, arguments).contains("locked"), "{tool}");
    }
}

#[test]
fn table_edits_work_on_the_second_table_and_in_a_batch() {
    let mut folio = Folio::started();
    let page = page_with(&mut folio, &format!("{TABLE}\n\nMiddle\n\n| A |\n| --- |\n| 1 |"));
    folio.ok("batch", json!({"calls": [
        {"tool": "add_table_row", "arguments": {"page_id": page, "table_index": 2, "cells": ["2"]}},
        {"tool": "add_table_column", "arguments": {"page_id": page, "table_index": 2, "header": "B", "cells": ["x", "y"]}},
    ]}));
    assert!(body(&mut folio, page).ends_with("| A | B |\n| --- | --- |\n| 1 | x |\n| 2 | y |\n"));
}

#[test]
fn merged_cells_are_not_restructured() {
    let mut folio = Folio::started();
    let page = page_with(&mut folio, TABLE);
    let store = folio.store();
    let content = store.get_page(page).unwrap().content.replace("\"colspan\":1", "\"colspan\":2");
    store.save_page(page, &content).unwrap();
    drop(store);
    assert!(folio.refused("add_table_row", json!({"page_id": page, "table_index": 1})).contains("merged"));
    assert!(folio.refused("delete_table_column", json!({"page_id": page, "table_index": 1, "column": 1})).contains("merged"));
}
