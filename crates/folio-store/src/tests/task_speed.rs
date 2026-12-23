use super::task_docs::*;
use super::new_store;
use std::time::{Duration, Instant};

#[test]
fn listing_2000_pages_is_quick() {
    let store = new_store();
    for number in 0..2000 {
        let filler = paragraph(vec![text(&"word ".repeat(200))]);
        let blocks = if number % 2 == 0 { vec![filler, list(vec![task("a @2026-12-30"), task("b")])] } else { vec![filler] };
        page_with(&store, "Page", blocks);
    }
    let started = Instant::now();
    let entries = store.list_page_tasks(None).unwrap();
    let taken = started.elapsed();
    println!("listed {} tasks in {taken:?}", entries.len());
    assert_eq!(entries.len(), 2000);
    assert!(taken < Duration::from_secs(2), "{taken:?}");
}
