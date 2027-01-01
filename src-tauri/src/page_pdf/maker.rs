use super::print_to_file::print_to_file;
use super::window::open_hidden;
use super::{CurrentPdf, Drawing};
use folio_store::{Store, now_millis};
use std::path::{Path, PathBuf};
use std::sync::mpsc::channel;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Manager};

const LOOK_EVERY: Duration = Duration::from_millis(500);
const DRAW_TIME: Duration = Duration::from_secs(25);
const PRINT_TIME: Duration = Duration::from_secs(15);
const PRINT_LOOK_EVERY: Duration = Duration::from_millis(100);
/// In the app's own folder, so no other user of the computer can read it.
const UNFINISHED_FILE: &str = "unfinished.pdf";

fn is_whole_pdf(bytes: &[u8]) -> bool {
    let end = &bytes[bytes.len().saturating_sub(1024)..];
    bytes.starts_with(b"%PDF-") && end.windows(5).any(|part| part == b"%%EOF")
}

/// The system prints in the background, so the file is ready once it has its end.
fn wait_for_file(file: &Path) -> Result<Vec<u8>, String> {
    let started = Instant::now();
    while started.elapsed() < PRINT_TIME {
        if let Ok(bytes) = std::fs::read(file) {
            if is_whole_pdf(&bytes) {
                return Ok(bytes);
            }
        }
        std::thread::sleep(PRINT_LOOK_EVERY);
    }
    Err("the system did not print the page in time".to_string())
}

fn draw_and_print(app: &AppHandle, page_id: i64, file: &Path) -> Result<Vec<u8>, String> {
    let (drawn, outcome) = channel();
    app.state::<CurrentPdf>().set(Some(Drawing { page_id, drawn }));
    let window = open_hidden(app)?;
    let printed = outcome
        .recv_timeout(DRAW_TIME)
        .unwrap_or_else(|_| Err("the page took too long to draw".to_string()))
        .and_then(|()| print_to_file(&window, file))
        .and_then(|()| wait_for_file(file));
    let _ = window.destroy();
    printed
}

fn make_one(app: &AppHandle, store: &Store, dir: &Path, page_id: i64) -> Result<String, String> {
    let file = dir.join(UNFINISHED_FILE);
    let _ = std::fs::remove_file(&file);
    let made = draw_and_print(app, page_id, &file);
    app.state::<CurrentPdf>().set(None);
    let _ = std::fs::remove_file(&file);
    Ok(store.save_attachment(&made?, "page.pdf", "application/pdf", &dir.join("files"))?.id)
}

/// Looks for requests with its own connection, so the app's is never held.
pub fn start_maker(app: AppHandle, dir: PathBuf) {
    std::thread::spawn(move || {
        let Ok(store) = Store::open(&dir.join(folio_store::DATABASE_FILE)) else { return };
        loop {
            while let (true, Ok(Some((request, page_id)))) = (store.has_pdf_requests().unwrap_or(false), store.take_pdf_request(now_millis())) {
                let made = make_one(&app, &store, &dir, page_id);
                let _ = store.finish_pdf_request(request, made.as_deref().map_err(String::as_str));
            }
            std::thread::sleep(LOOK_EVERY);
        }
    });
}

#[cfg(test)]
mod tests {
    use super::is_whole_pdf;

    #[test]
    fn a_pdf_is_whole_once_it_has_its_end() {
        assert!(is_whole_pdf(b"%PDF-1.4 x\n%%EOF\n"));
        for part in [&b""[..], b"%PDF-1.4", b"%%EOF", b"hello %%EOF"] {
            assert!(!is_whole_pdf(part));
        }
    }
}
