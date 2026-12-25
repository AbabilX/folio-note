mod common;

use common::{Folio, first_number};
use serde_json::json;
use std::time::{Duration, Instant};

const ROWS: usize = 1500;
const PAGES: usize = 1500;

fn body(number: usize) -> String {
    let text = format!("server deploy cost report number {number} ").repeat(40);
    format!(r#"{{"type":"doc","content":[{{"type":"paragraph","content":[{{"type":"text","text":"{text}"}}]}}]}}"#)
}

#[test]
#[ignore]
fn filtering_and_searching_a_big_notebook_stay_quick() {
    let mut folio = Folio::started();
    let space = folio.home_space();
    let database = first_number(&folio.ok("create_database", json!({"space_id": space, "title": "Big", "fields": [
        {"name": "Points", "kind": "number"}, {"name": "Priority", "kind": "select", "options": ["Low", "High"]}, {"name": "Note", "kind": "text"}
    ]})));
    let store = folio.store();
    let fields = store.get_database(database).unwrap().fields;
    for number in 0..PAGES + ROWS {
        let parent = (number >= PAGES).then_some(database);
        let page = store.create_node(space, parent, "page", &format!("Item {number}"), None).unwrap();
        store.save_page(page.id, &body(number)).unwrap();
        if parent.is_some() {
            store.set_row_value(page.id, fields[0].id, Some(&number.to_string())).unwrap();
            store.set_row_value(page.id, fields[1].id, Some(&fields[1].options[number % 2].id.to_string())).unwrap();
            store.set_row_value(page.id, fields[2].id, Some("monthly server note")).unwrap();
        }
    }
    folio.ok("search", json!({"query": "warm"}));
    let calls = [
        ("read_database", json!({"database_id": database, "where": [{"field": "Points", "op": "gt", "value": 2000}, {"field": "Priority", "op": "is", "value": "High"}], "sort": {"field": "Points", "descending": true}})),
        ("search", json!({"query": "server deploy cost"})),
        ("search", json!({"query": "how much was the server budget"})),
    ];
    for (tool, arguments) in calls {
        let started = Instant::now();
        folio.ok(tool, arguments.clone());
        let took = started.elapsed();
        println!("{tool} {arguments}: {took:?}");
        assert!(cfg!(debug_assertions) || took < Duration::from_millis(100), "{tool}: {took:?}");
    }
}
