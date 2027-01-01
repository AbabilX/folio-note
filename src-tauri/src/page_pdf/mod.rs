//! "Make a PDF of this page": folio-mcp asks in the shared database. The maker
//! here opens a hidden window that draws the page for paper, lets the system
//! print it into a file, saves that file and answers in the database.
pub mod commands;
mod maker;
mod print_to_file;
mod window;

use std::sync::Mutex;
use std::sync::mpsc::Sender;

pub use maker::start_maker;

/// The page that is being drawn, and where its window says how it went.
struct Drawing {
    page_id: i64,
    drawn: Sender<Result<(), String>>,
}

/// One PDF is made at a time.
#[derive(Default)]
pub struct CurrentPdf(Mutex<Option<Drawing>>);

impl CurrentPdf {
    fn set(&self, drawing: Option<Drawing>) {
        *self.0.lock().unwrap_or_else(|poisoned| poisoned.into_inner()) = drawing;
    }

    fn page_id(&self) -> Option<i64> {
        self.0.lock().ok()?.as_ref().map(|drawing| drawing.page_id)
    }

    fn report(&self, outcome: Result<(), String>) {
        if let Ok(Some(drawing)) = self.0.lock().as_deref() {
            let _ = drawing.drawn.send(outcome);
        }
    }
}
