use super::attachments::PageAttachments;
use super::links::{attachment_ids, rewrite_attachment_links};
use super::page_links::rewrite_page_links;
use super::plan::{Entry, Plan};
use super::ExportSummary;
use crate::zip_out::ZipOut;
use crate::{Result, locked};
use folio_store::Store;
use std::collections::HashMap;
use std::path::Path;
use std::sync::Mutex;

pub struct Walker<'a> {
    store: &'a Mutex<Store>,
    files_dir: &'a Path,
    zip: ZipOut,
    copies: PageAttachments,
    page_paths: HashMap<i64, String>,
    summary: ExportSummary,
}

pub fn page_markdown(content: &str) -> Option<String> {
    if content.trim().is_empty() {
        return Some(String::new());
    }
    let doc = serde_json::from_str(content).ok()?;
    Some(folio_markdown::doc_to_markdown(&doc))
}

pub fn with_title(title: &str, body: &str) -> String {
    let title = title.trim();
    if title.is_empty() { body.to_string() } else { format!("# {title}\n\n{body}") }
}

impl<'a> Walker<'a> {
    pub fn new(store: &'a Mutex<Store>, files_dir: &'a Path, zip: ZipOut) -> Self {
        Self { store, files_dir, zip, copies: PageAttachments::default(), page_paths: HashMap::new(), summary: ExportSummary::default() }
    }

    pub fn finish(mut self) -> Result<ExportSummary> {
        self.summary.attachments = self.copies.copied();
        self.zip.finish()?;
        Ok(self.summary)
    }

    pub fn abandon(self) {
        self.zip.abandon();
    }

    pub fn write_plan(&mut self, plan: Plan) -> Result<()> {
        self.summary.spaces = plan.spaces;
        self.summary.skipped = plan.skipped;
        self.page_paths = plan.page_paths;
        for entry in plan.entries {
            match entry {
                Entry::Folder(path) => self.zip.add_folder(&path)?,
                Entry::Page { id, folder, file } => self.write_page(id, &folder, &file)?,
                Entry::File { zip_path, source } => {
                    self.zip.add_file(&zip_path, &source)?;
                    self.summary.files += 1;
                }
            }
        }
        Ok(())
    }

    fn write_page(&mut self, id: i64, folder: &str, file: &str) -> Result<()> {
        let page = locked(self.store)?.get_page(id)?;
        let Some(body) = page_markdown(&page.content) else {
            self.summary.skipped += 1;
            return Ok(());
        };
        let mut paths = HashMap::new();
        for attachment_id in attachment_ids(&body) {
            if let Some(path) = self.copies.copy_into(self.store, self.files_dir, &mut self.zip, folder, &attachment_id)? {
                paths.insert(attachment_id, path);
            }
        }
        let body = rewrite_page_links(&rewrite_attachment_links(&body, &paths), folder, &self.page_paths);
        self.zip.add_bytes(&format!("{folder}/{file}"), with_title(&page.title, &body).as_bytes())?;
        self.summary.pages += 1;
        Ok(())
    }
}
