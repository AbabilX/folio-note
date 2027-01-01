mod common;

use common::{Folio, first_number};
use serde_json::json;
use std::thread::JoinHandle;
use std::time::Duration;

const PDF: &[u8] = b"%PDF-1.4\n%%EOF";

fn page(folio: &mut Folio) -> i64 {
    let space = folio.home_space();
    first_number(&folio.ok("create_page", json!({"space_id": space, "title": "Trip: 1/2", "markdown": "Pack"})))
}

/// Stands in for the app: takes one request and answers it.
fn app_that_answers(folio: &Folio, problem: Option<&'static str>) -> JoinHandle<i64> {
    let (store, files) = (folio.store(), folio.data_dir.join("files"));
    std::thread::spawn(move || {
        for _ in 0..200 {
            if let Some((id, page)) = store.take_pdf_request(folio_store::now_millis()).unwrap() {
                let saved = store.save_attachment(PDF, "page.pdf", "application/pdf", &files).unwrap();
                store.finish_pdf_request(id, problem.map_or(Ok(saved.id.as_str()), Err)).unwrap();
                return page;
            }
            std::thread::sleep(Duration::from_millis(50));
        }
        panic!("nothing was asked");
    })
}

#[test]
fn the_pdf_becomes_a_file_next_to_the_page() {
    let mut folio = Folio::started();
    let page = page(&mut folio);
    let app = app_that_answers(&folio, None);
    let said = folio.ok("make_pdf", json!({"page_id": page}));
    assert_eq!(app.join().unwrap(), page);
    assert!(said.contains(".pdf") && said.contains("Trip"), "{said}");
    let space = folio.home_space();
    let tree = folio.ok("list_tree", json!({"space_id": space}));
    assert!(tree.contains("[file ") && tree.contains("Trip 12.pdf"), "{tree}");
}

#[test]
fn a_problem_in_the_app_is_told_and_no_file_is_made() {
    let mut folio = Folio::started();
    let page = page(&mut folio);
    let app = app_that_answers(&folio, Some("the page could not be drawn"));
    assert!(folio.refused("make_pdf", json!({"page_id": page})).contains("could not be drawn"));
    app.join().unwrap();
    let space = folio.home_space();
    assert!(!folio.ok("list_tree", json!({"space_id": space})).contains(".pdf"));
}

#[test]
fn without_the_app_it_says_so_and_leaves_nothing_waiting() {
    let mut folio = Folio::started();
    let page = page(&mut folio);
    assert!(folio.refused("make_pdf", json!({"page_id": page})).contains("open"));
    assert!(!folio.store().has_pdf_requests().unwrap());
}

#[test]
fn a_missing_page_and_a_batch_are_refused() {
    let mut folio = Folio::started();
    let page = page(&mut folio);
    folio.refused("make_pdf", json!({"page_id": 999}));
    folio.refused("make_pdf", json!({}));
    for atomic in [true, false] {
        let said = folio.refused("batch", json!({"atomic": atomic, "calls": [{"tool": "make_pdf", "arguments": {"page_id": page}}]}));
        assert!(said.contains("Nothing ran"), "{said}");
    }
    assert!(!folio.store().has_pdf_requests().unwrap());
}
