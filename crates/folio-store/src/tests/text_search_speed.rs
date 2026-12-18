use super::{first_space, temp_dir};
use crate::Store;
use std::time::Instant;

const PAGES: usize = 5000;
const WORDS_PER_PAGE: usize = 300;

const SYLLABLES: [&str; 16] = ["ka", "lo", "mi", "ter", "san", "po", "ri", "ven", "da", "শো", "না", "বা", "ংলা", "মা", "কি", "রে"];

fn next(seed: &mut u64) -> usize {
    *seed = seed.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407);
    (*seed >> 33) as usize
}

fn word(seed: &mut u64) -> String {
    let length = 2 + next(seed) % 3;
    (0..length).map(|_| SYLLABLES[next(seed) % SYLLABLES.len()]).collect()
}

fn page_doc(seed: &mut u64) -> String {
    let words: Vec<String> = (0..WORDS_PER_PAGE).map(|_| word(seed)).collect();
    format!(r#"{{"type":"doc","content":[{{"type":"paragraph","content":[{{"type":"text","text":"{}"}}]}}]}}"#, words.join(" "))
}

fn fill(store: &Store) {
    let space = first_space(store);
    let mut seed = 7;
    store.conn.execute_batch("BEGIN").unwrap();
    for number in 0..PAGES {
        store
            .conn
            .execute(
                "INSERT INTO nodes (space_id, kind, title, position, content, updated_at) VALUES (?1, 'page', ?2, ?3, ?4, 0)",
                rusqlite::params![space, format!("Page {number}"), number as i64, page_doc(&mut seed)],
            )
            .unwrap();
    }
    store.conn.execute_batch("COMMIT").unwrap();
}

#[test]
#[ignore]
fn five_thousand_pages_search_quickly() {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let store = Store::open(&dir.join("folio.db")).unwrap();
    fill(&store);
    let started = Instant::now();
    store.search_text("word1", None, 20, 0).unwrap();
    println!("first search (indexes {PAGES} pages): {:?}", started.elapsed());
    let queries = ["k", "ka", "kalo", "kaloter", "শোনা", "বাংলা", "kalo mi", "missing"];
    for query in queries {
        let started = Instant::now();
        let rounds = 20;
        let mut found = 0;
        for _ in 0..rounds {
            found = store.search_text(query, None, 20, 0).unwrap().len();
        }
        println!("{query:>12}: {:?} per search, {found} shown", started.elapsed() / rounds);
    }
}
