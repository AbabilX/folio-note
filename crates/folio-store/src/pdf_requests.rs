//! "Make a PDF of this page": folio-mcp asks here, and the running app, which
//! can draw a page, makes the PDF and answers in the same row.
use super::{Result, Store, db_err};
use rusqlite::{OptionalExtension, params};

pub const MAX_WAITING_PDFS: usize = 5;
pub const PDF_REQUEST_MAX_AGE_MS: i64 = 5 * 60 * 1000;

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum PdfProgress {
    Waiting,
    Working,
    /// The id of the saved PDF attachment.
    Done(String),
    Failed(String),
    Gone,
}

impl Store {
    pub fn add_pdf_request(&self, page_id: i64, now: i64) -> Result<i64> {
        self.get_page(page_id)?;
        self.in_one_write(|| {
            self.conn.execute("DELETE FROM pdf_requests WHERE created_at < ?1", [now - PDF_REQUEST_MAX_AGE_MS]).map_err(db_err)?;
            let waiting: i64 = self.conn.query_row("SELECT COUNT(*) FROM pdf_requests", [], |row| row.get(0)).map_err(db_err)?;
            if waiting as usize >= MAX_WAITING_PDFS {
                return Err(format!("{MAX_WAITING_PDFS} PDFs are being made already; wait for one to finish"));
            }
            self.conn.execute("INSERT INTO pdf_requests (page_id, created_at) VALUES (?1, ?2)", params![page_id, now]).map_err(db_err)?;
            Ok(self.conn.last_insert_rowid())
        })
    }

    /// Cheap read-only check, so the app only writes when there is work.
    pub fn has_pdf_requests(&self) -> Result<bool> {
        self.conn.query_row("SELECT EXISTS(SELECT 1 FROM pdf_requests WHERE state = 'waiting')", [], |row| row.get(0)).map_err(db_err)
    }

    /// The oldest waiting request as (request id, page id). Each is taken once.
    pub fn take_pdf_request(&self, now: i64) -> Result<Option<(i64, i64)>> {
        self.conn
            .query_row(
                "UPDATE pdf_requests SET state = 'working'
                 WHERE id = (SELECT MIN(id) FROM pdf_requests WHERE state = 'waiting' AND created_at >= ?1)
                 RETURNING id, page_id",
                [now - PDF_REQUEST_MAX_AGE_MS],
                |row| Ok((row.get(0)?, row.get(1)?)),
            )
            .optional()
            .map_err(db_err)
    }

    /// `Ok` is the id of the saved PDF, `Err` what went wrong. Nothing happens
    /// when the one who asked gave up.
    pub fn finish_pdf_request(&self, id: i64, outcome: std::result::Result<&str, &str>) -> Result<()> {
        let (state, answer) = match outcome {
            Ok(attachment_id) => ("done", attachment_id),
            Err(problem) => ("failed", problem),
        };
        self.conn.execute("UPDATE pdf_requests SET state = ?2, answer = ?3 WHERE id = ?1", params![id, state, answer]).map_err(db_err)?;
        Ok(())
    }

    pub fn pdf_progress(&self, id: i64) -> Result<PdfProgress> {
        let row: Option<(String, String)> = self
            .conn
            .query_row("SELECT state, answer FROM pdf_requests WHERE id = ?1", [id], |row| Ok((row.get(0)?, row.get(1)?)))
            .optional()
            .map_err(db_err)?;
        Ok(match row {
            None => PdfProgress::Gone,
            Some((state, answer)) => match state.as_str() {
                "done" => PdfProgress::Done(answer),
                "failed" => PdfProgress::Failed(answer),
                "working" => PdfProgress::Working,
                _ => PdfProgress::Waiting,
            },
        })
    }

    pub fn remove_pdf_request(&self, id: i64) -> Result<()> {
        self.conn.execute("DELETE FROM pdf_requests WHERE id = ?1", [id]).map_err(db_err)?;
        Ok(())
    }
}
