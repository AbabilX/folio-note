use crate::job::Job;
use crate::paths::file_name;
use crate::plan::{Item, ItemKind};
use crate::source::Source;
use crate::{ProgressFn, Result};
use folio_store::Attachment;

fn mime_of(name: &str) -> &'static str {
    let extension = name.rsplit_once('.').map(|(_, ext)| ext.to_ascii_lowercase()).unwrap_or_default();
    match extension.as_str() {
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "svg" => "image/svg+xml",
        "pdf" => "application/pdf",
        "csv" => "text/csv",
        "txt" => "text/plain",
        "xlsx" => "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "docx" => "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        _ => "application/octet-stream",
    }
}

impl Job<'_> {
    pub fn attachment_for(&mut self, path: &str, source: &mut dyn Source) -> Result<Attachment> {
        if let Some(attachment) = self.attachments.get(path) {
            return Ok(attachment.clone());
        }
        let bytes = source.read(path)?;
        let name = file_name(path);
        let attachment = self.locked()?.save_attachment(&bytes, name, mime_of(name), self.files_dir)?;
        self.attachments.insert(path.to_string(), attachment.clone());
        self.summary.files += 1;
        Ok(attachment)
    }

    pub fn add_loose_files(&mut self, plan: &[Item], node_ids: &[Option<i64>], source: &mut dyn Source, progress: &mut ProgressFn) -> Result<()> {
        for item in plan.iter().filter(|item| item.kind == ItemKind::File) {
            let Some(path) = &item.source else { continue };
            if self.attachments.contains_key(path) {
                continue;
            }
            let attachment = self.attachment_for(path, source)?;
            let parent = item.parent.and_then(|index| node_ids[index]);
            self.create(parent, "file", &item.title, Some(&attachment.id))?;
            self.step(progress);
        }
        Ok(())
    }
}
