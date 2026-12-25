use super::{first_space, temp_dir};
use crate::{AgentQuery, Store};
use std::time::{Duration, Instant};

const PAGES: usize = 1500;
const ROWS: usize = 1500;
const WORDS: [&str; 8] = ["server", "deploy", "cost", "march", "বাজার", "খরচ", "report", "plan"];

fn body(number: usize) -> String {
    let words: Vec<&str> = (0..300).map(|index| WORDS[(number * 7 + index * 3 + index / 5) % WORDS.len()]).collect();
    format!(r#"{{"type":"doc","content":[{{"type":"paragraph","content":[{{"type":"text","text":"{}"}}]}}]}}"#, words.join(" "))
}

fn fill(store: &Store) {
    let space = first_space(store);
    let database = store.create_database(space, None, "Big").unwrap().id;
    let fields: Vec<i64> = ["Author", "City", "Note", "Code"]
        .iter()
        .map(|name| store.add_database_field(database, name, "text").unwrap().id)
        .collect();
    store.conn.execute_batch("BEGIN").unwrap();
    for number in 0..PAGES + ROWS {
        let parent = (number >= PAGES).then_some(database);
        store
            .conn
            .execute(
                "INSERT INTO nodes (space_id, parent_id, kind, title, position, content, updated_at) VALUES (?1, ?2, 'page', ?3, ?4, ?5, 0)",
                rusqlite::params![space, parent, format!("Item {number}"), number as i64, body(number)],
            )
            .unwrap();
        let page = store.conn.last_insert_rowid();
        for field in fields.iter().filter(|_| parent.is_some()) {
            let value = format!("value {} {}", WORDS[number % WORDS.len()], number);
            store
                .conn
                .execute("INSERT INTO database_values VALUES (?1, ?2, ?3)", rusqlite::params![page, field, value])
                .unwrap();
        }
    }
    store.conn.execute_batch("COMMIT").unwrap();
}

#[test]
#[ignore]
fn agent_search_stays_under_a_tenth_of_a_second() {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let store = Store::open(&dir.join("folio.db")).unwrap();
    fill(&store);
    store.search_text("warm", None, 1, 0).unwrap();
    for text in ["server", "server deploy cost", "how much was the server budget", "বাজারের হিসাব", "value 2999", "zzz", "a b c d e f g h i j k l m n o p"] {
        let query = AgentQuery { text, space_id: None, kind: None, limit: 20, offset: 0 };
        let started = Instant::now();
        let found = store.search_for_agent(&query).unwrap().hits.len();
        let took = started.elapsed();
        println!("{text:>32}: {took:?}, {found} shown");
        assert!(cfg!(debug_assertions) || took < Duration::from_millis(100), "{text}: {took:?}");
    }
}
