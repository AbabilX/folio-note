use super::{first_space, new_store};
use crate::{AgentQuery, Store};

fn page(store: &Store, title: &str, body: &str) -> i64 {
    let id = store.create_node(first_space(store), None, "page", title, None).unwrap().id;
    let content = serde_json::json!({"type": "doc", "content": [{"type": "paragraph", "content": [{"type": "text", "text": body}]}]});
    store.save_page(id, &content.to_string()).unwrap();
    id
}

fn found(store: &Store, query: &str, limit: i64) -> Vec<i64> {
    let query = AgentQuery { text: query, space_id: None, kind: None, limit, offset: 0 };
    store.search_for_agent(&query).unwrap().hits.iter().map(|hit| hit.node.id).collect()
}

fn longer_orders(store: &Store) {
    for number in 120..160 {
        page(store, &format!("Order {number}"), &format!("Order {number} was paid."));
    }
}

#[test]
fn the_exact_number_comes_before_longer_numbers() {
    let store = new_store();
    longer_orders(&store);
    let exact = page(&store, "Order 12", "Order 12 was paid.");
    for query in ["Order 12", "status of Order 12", "Order 12 কোথায়", "12"] {
        assert_eq!(found(&store, query, 5)[0], exact, "{query}");
    }
}

#[test]
fn an_exact_number_in_the_text_beats_a_longer_number_in_a_title() {
    let store = new_store();
    longer_orders(&store);
    let exact = page(&store, "Payments", "order 12 came late");
    assert_eq!(found(&store, "Order 12", 5)[0], exact);
}

#[test]
fn an_exact_bangla_number_and_title_come_first() {
    let store = new_store();
    page(&store, "রসিদ ১২৫", "টাকা দেওয়া হয়েছে");
    page(&store, "বাজারের হিসাব", "বাজার বাজার বাজার");
    let receipt = page(&store, "রসিদ ১২", "টাকা বাকি");
    let market = page(&store, "বাজার", "তালিকা");
    assert_eq!(found(&store, "রসিদ ১২", 5)[0], receipt);
    assert_eq!(found(&store, "বাজার", 5)[0], market);
}

#[test]
fn a_longer_word_in_a_title_still_beats_a_mention_in_the_text() {
    let store = new_store();
    page(&store, "Diary", "one plan among many other things that happened on that long day");
    let plans = page(&store, "Plans", "everything for the summer");
    assert_eq!(found(&store, "plan", 5)[0], plans);
}

#[test]
fn an_exact_row_value_and_file_name_come_first() {
    let store = new_store();
    let space = first_space(&store);
    let database = store.create_database(space, None, "Rooms").unwrap().id;
    let field = store.add_database_field(database, "Room", "number").unwrap();
    let row = |title: &str, value: &str| {
        let id = store.create_node(space, Some(database), "page", title, None).unwrap().id;
        store.set_row_value(id, field.id, Some(value)).unwrap();
        id
    };
    row("Rahim", "120");
    let exact = row("Karim", "12");
    assert_eq!(found(&store, "12", 5)[0], exact);
    store.create_node(space, None, "folder", "Box 77", None).unwrap();
    let folder = store.create_node(space, None, "folder", "Box 7", None).unwrap().id;
    assert_eq!(found(&store, "box 7", 5)[0], folder);
}
