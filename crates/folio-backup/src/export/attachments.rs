use super::names::{UsedNames, link_path, safe_name};
use crate::zip_out::ZipOut;
use crate::{Result, locked};
use folio_store::Store;
use std::collections::HashMap;
use std::path::Path;
use std::sync::Mutex;

const ATTACHMENTS_FOLDER: &str = "attachments";

#[derive(Default)]
struct FolderCopies {
    used: UsedNames,
    by_id: HashMap<String, String>,
}

#[derive(Default)]
pub struct PageAttachments {
    folders: HashMap<String, FolderCopies>,
    copied: usize,
}

pub fn split_extension(name: &str) -> (&str, &str) {
    match name.rfind('.') {
        Some(dot) if dot > 0 => name.split_at(dot),
        _ => (name, ""),
    }
}

impl PageAttachments {
    pub fn copied(&self) -> usize {
        self.copied
    }

    pub fn copy_into(
        &mut self,
        store: &Mutex<Store>,
        files_dir: &Path,
        zip: &mut ZipOut,
        folder: &str,
        id: &str,
    ) -> Result<Option<String>> {
        let copies = self.folders.entry(folder.to_string()).or_default();
        if let Some(name) = copies.by_id.get(id) {
            return Ok(Some(link_path(&format!("{ATTACHMENTS_FOLDER}/{name}"))));
        }
        let Ok(attachment) = locked(store)?.get_attachment(id, files_dir) else {
            return Ok(None);
        };
        let source = Path::new(&attachment.path);
        if !source.is_file() {
            return Ok(None);
        }
        let clean = safe_name(&attachment.name);
        let (stem, extension) = split_extension(&clean);
        let name = copies.used.unique(stem, extension);
        zip.add_file(&format!("{folder}/{ATTACHMENTS_FOLDER}/{name}"), source)?;
        copies.by_id.insert(id.to_string(), name.clone());
        self.copied += 1;
        Ok(Some(link_path(&format!("{ATTACHMENTS_FOLDER}/{name}"))))
    }
}

#[cfg(test)]
mod tests {
    use super::split_extension;

    #[test]
    fn splits_the_last_extension() {
        assert_eq!(split_extension("report.final.pdf"), ("report.final", ".pdf"));
        assert_eq!(split_extension("noext"), ("noext", ""));
        assert_eq!(split_extension(".hidden"), (".hidden", ""));
    }
}
