use super::databases::new_database;
use super::{first_space, temp_dir};
use crate::Store;
use std::time::{Duration, Instant};

const ROWS: usize = 2000;
const FIELDS: usize = 10;
const SENTENCES_PER_PAGE: usize = 40;
const LIMIT: Duration = Duration::from_millis(150);

fn body() -> String {
    let paragraph = r#"{"type":"paragraph","content":[{"type":"text","text":"আজকের কাজ and a longer line of notes about the plan"}]}"#;
    format!(r#"{{"type":"doc","content":[{}]}}"#, vec![paragraph; SENTENCES_PER_PAGE].join(","))
}

fn fill(store: &Store) -> i64 {
    let database = new_database(store, "Big");
    let fields: Vec<i64> = (0..FIELDS).map(|number| store.add_database_field(database, &format!("Field {number}"), "text").unwrap().id).collect();
    let (space, body) = (first_space(store), body());
    store.conn.execute_batch("BEGIN").unwrap();
    for number in 0..ROWS {
        let sql = "INSERT INTO nodes (space_id, parent_id, kind, title, position, content, updated_at) VALUES (?1, ?2, 'page', ?3, ?4, ?5, 0)";
        store.conn.execute(sql, rusqlite::params![space, database, format!("Row {number}"), number as i64, body]).unwrap();
        let row = store.conn.last_insert_rowid();
        store.conn.execute("INSERT INTO page_tags VALUES (?1, 'work', 'Work', 0)", [row]).unwrap();
        for field in &fields {
            store.conn.execute("INSERT INTO database_values VALUES (?1, ?2, ?3)", rusqlite::params![row, field, format!("Value {number}")]).unwrap();
        }
    }
    store.conn.execute_batch("COMMIT").unwrap();
    database
}

#[test]
#[ignore]
fn a_database_with_two_thousand_rows_opens_quickly() {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let store = Store::open(&dir.join("folio.db")).unwrap();
    let database = fill(&store);
    let rounds = 10;
    let started = Instant::now();
    for _ in 0..rounds {
        let snapshot = store.get_database(database).unwrap();
        assert_eq!((snapshot.rows.len(), snapshot.rows[ROWS - 1].values.len()), (ROWS, FIELDS));
    }
    let average = started.elapsed() / rounds;
    println!("get_database with {ROWS} rows and {FIELDS} fields: {average:?}");
    assert!(cfg!(debug_assertions) || average < LIMIT, "{average:?} is over {LIMIT:?}");
    let started = Instant::now();
    let copy = store.duplicate_node(database).unwrap().id;
    println!("duplicate it: {:?}", started.elapsed());
    assert_eq!(store.get_database(copy).unwrap().rows.len(), ROWS);
    let _ = std::fs::remove_dir_all(dir);
}
