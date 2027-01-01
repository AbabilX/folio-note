use super::{first_space, new_store};
use crate::{MAX_WAITING_PDFS, PDF_REQUEST_MAX_AGE_MS, PdfProgress, Store};

const NOW: i64 = 1_000_000_000;

fn with_page() -> (Store, i64) {
    let store = new_store();
    let space = first_space(&store);
    let page = store.create_node(space, None, "page", "Plan", None).unwrap().id;
    (store, page)
}

#[test]
fn a_request_goes_from_waiting_to_done() {
    let (store, page) = with_page();
    let id = store.add_pdf_request(page, NOW).unwrap();
    assert!(store.has_pdf_requests().unwrap());
    assert_eq!(store.pdf_progress(id).unwrap(), PdfProgress::Waiting);
    assert_eq!(store.take_pdf_request(NOW).unwrap(), Some((id, page)));
    assert_eq!(store.pdf_progress(id).unwrap(), PdfProgress::Working);
    assert_eq!(store.take_pdf_request(NOW).unwrap(), None, "taken once");
    assert!(!store.has_pdf_requests().unwrap());
    store.finish_pdf_request(id, Ok("abc")).unwrap();
    assert_eq!(store.pdf_progress(id).unwrap(), PdfProgress::Done("abc".into()));
    store.remove_pdf_request(id).unwrap();
    assert_eq!(store.pdf_progress(id).unwrap(), PdfProgress::Gone);
}

#[test]
fn a_problem_is_kept_for_the_one_who_asked() {
    let (store, page) = with_page();
    let id = store.add_pdf_request(page, NOW).unwrap();
    store.take_pdf_request(NOW).unwrap();
    store.finish_pdf_request(id, Err("no paper")).unwrap();
    assert_eq!(store.pdf_progress(id).unwrap(), PdfProgress::Failed("no paper".into()));
}

#[test]
fn a_withdrawn_request_is_not_made_and_cannot_be_finished() {
    let (store, page) = with_page();
    let id = store.add_pdf_request(page, NOW).unwrap();
    store.remove_pdf_request(id).unwrap();
    assert_eq!(store.take_pdf_request(NOW).unwrap(), None);
    store.finish_pdf_request(id, Ok("abc")).unwrap();
    assert_eq!(store.pdf_progress(id).unwrap(), PdfProgress::Gone);
}

#[test]
fn requests_come_out_oldest_first_and_old_ones_are_dropped() {
    let (store, page) = with_page();
    store.add_pdf_request(page, NOW).unwrap();
    let later = NOW + PDF_REQUEST_MAX_AGE_MS + 1;
    let first = store.add_pdf_request(page, later).unwrap();
    store.add_pdf_request(page, later).unwrap();
    assert_eq!(store.take_pdf_request(later).unwrap(), Some((first, page)));
}

#[test]
fn too_many_waiting_and_things_that_are_no_page_are_refused() {
    let (store, page) = with_page();
    assert!(store.add_pdf_request(page + 99, NOW).is_err());
    let folder = store.create_node(first_space(&store), None, "folder", "F", None).unwrap().id;
    assert!(store.add_pdf_request(folder, NOW).is_err());
    for _ in 0..MAX_WAITING_PDFS {
        store.add_pdf_request(page, NOW).unwrap();
    }
    assert!(store.add_pdf_request(page, NOW).unwrap_err().contains("wait"));
}
