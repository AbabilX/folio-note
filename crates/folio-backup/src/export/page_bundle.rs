use super::attachments::PageAttachments;
use super::links::{attachment_ids, rewrite_attachment_links};
use super::names::safe_name;
use crate::zip_out::ZipOut;
use crate::Result;
use folio_store::Store;
use std::collections::HashMap;
use std::path::Path;
use std::sync::Mutex;

fn write_bundle(store: &Mutex<Store>, files_dir: &Path, zip: &mut ZipOut, folder: &str, markdown: &str) -> Result<usize> {
    zip.add_folder(&format!("{folder}/"))?;
    let mut copies = PageAttachments::default();
    let mut paths = HashMap::new();
    for id in attachment_ids(markdown) {
        if let Some(path) = copies.copy_into(store, files_dir, zip, folder, &id)? {
            paths.insert(id, path);
        }
    }
    let text = rewrite_attachment_links(markdown, &paths);
    zip.add_bytes(&format!("{folder}/{folder}.md"), text.as_bytes())?;
    Ok(copies.copied())
}

pub fn export_page_bundle(store: &Mutex<Store>, files_dir: &Path, title: &str, markdown: &str, out: &Path) -> Result<usize> {
    let folder = safe_name(title);
    let mut zip = ZipOut::create(out)?;
    match write_bundle(store, files_dir, &mut zip, &folder, markdown) {
        Ok(copied) => zip.finish().map(|()| copied),
        Err(error) => {
            zip.abandon();
            Err(error)
        }
    }
}
