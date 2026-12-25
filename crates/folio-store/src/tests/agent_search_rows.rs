use super::{first_space, new_store};
use crate::{AgentQuery, AgentResults, FieldOption, PropertiesChange, Store};

fn database(store: &Store) -> (i64, i64, i64) {
    let database = store.create_database(first_space(store), None, "Books").unwrap().id;
    let author = store.add_database_field(database, "Author", "text").unwrap().id;
    let genre = store.add_database_field(database, "Genre", "multi_select").unwrap().id;
    let options = [FieldOption { id: 7, name: "Poetry".into(), color: "blue".into() }];
    store.update_database_field(genre, "Genre", &options).unwrap();
    (database, author, genre)
}

fn row(store: &Store, database: i64, title: &str) -> i64 {
    store.create_node(first_space(store), Some(database), "page", title, None).unwrap().id
}

fn find(store: &Store, query: &str) -> AgentResults {
    store.search_for_agent(&AgentQuery { text: query, space_id: None, kind: None, limit: 20, offset: 0 }).unwrap()
}

#[test]
fn rows_are_found_by_field_values_options_tags_and_link() {
    let store = new_store();
    let (database, author, genre) = database(&store);
    let book = row(&store, database, "Gitanjali");
    store.set_row_value(book, author, Some("Rabindranath")).unwrap();
    store.set_row_value(book, genre, Some("[7]")).unwrap();
    let change: PropertiesChange =
        serde_json::from_value(serde_json::json!({"tags": ["nobel"], "url": "https://example.com/a_b%20c"})).unwrap();
    store.set_page_properties(book, &change).unwrap();
    for (query, shown) in [
        ("Rabindranath", "Author: Rabindranath"),
        ("indranat", "Author: Rabindranath"),
        ("poetry", "Genre: Poetry"),
        ("nobel", "Tags: nobel"),
        ("a_b%20", "Link: https://example.com/a_b%20c"),
    ] {
        let found = find(&store, query);
        assert_eq!(found.hits.len(), 1, "{query}");
        assert_eq!(found.hits[0].fields, [shown], "{query}");
    }
}

#[test]
fn percent_and_underscore_are_literal_in_values() {
    let store = new_store();
    let (database, author, _) = database(&store);
    let book = row(&store, database, "One");
    store.set_row_value(book, author, Some("abc")).unwrap();
    assert!(find(&store, "%").hits.is_empty());
    assert!(find(&store, "a_c").hits.is_empty());
}

#[test]
fn trashed_rows_and_databases_are_ignored() {
    let store = new_store();
    let (database, author, _) = database(&store);
    let gone = row(&store, database, "Gone");
    store.set_row_value(gone, author, Some("Nazrul")).unwrap();
    store.trash_node(gone).unwrap();
    assert!(find(&store, "Nazrul").hits.is_empty());
    let kept = row(&store, database, "Kept");
    store.set_row_value(kept, author, Some("Jibanananda")).unwrap();
    store.trash_node(database).unwrap();
    assert!(find(&store, "Jibanananda").hits.is_empty());
}

#[test]
fn damaged_options_and_values_do_not_break_search() {
    let store = new_store();
    let (database, author, genre) = database(&store);
    let book = row(&store, database, "Odd");
    store.set_row_value(book, author, Some("Lalon")).unwrap();
    store.conn.execute("INSERT INTO database_values VALUES (?1, ?2, x'ff00')", [book, genre]).unwrap();
    let broken = row(&store, database, "Broken");
    store.conn.execute("INSERT INTO database_values VALUES (?1, ?2, x'ff00')", [broken, author]).unwrap();
    for options in ["not json", "[\"text\", 5]", "{}"] {
        store.conn.execute("UPDATE database_fields SET options = ?1 WHERE id = ?2", rusqlite::params![options, genre]).unwrap();
        assert_eq!(find(&store, "Lalon").hits.len(), 1, "{options}");
    }
}

#[test]
fn long_values_are_cut_in_the_shown_field() {
    let store = new_store();
    let (database, author, _) = database(&store);
    let book = row(&store, database, "Long");
    store.set_row_value(book, author, Some(&"word ".repeat(390))).unwrap();
    let shown = find(&store, "word").hits[0].fields[0].chars().count();
    assert!(shown < 220, "{shown}");
}
