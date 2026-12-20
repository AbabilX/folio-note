use crate::job::{Job, PlannedPage};
use crate::links::{LinkTarget, rewrite_links};
use crate::paths::parent_dir;
use crate::resolve::Target;
use crate::source::Source;
use crate::Result;
use folio_markdown::{AttachmentInfo, markdown_to_doc};

const MAX_PAGE_BYTES: usize = 5 * 1024 * 1024;

impl Job<'_> {
    fn href_for(&mut self, target: Target, source: &mut dyn Source) -> Result<String> {
        match target {
            Target::Page(id) => Ok(format!("folio://page/{id}")),
            Target::File(path) => Ok(format!("attachment:{}", self.attachment_for(&path, source)?.id)),
        }
    }

    fn attachment_info(&self, id: &str) -> Option<AttachmentInfo> {
        let attachment = self.attachments.values().find(|attachment| attachment.id == id)?;
        Some(AttachmentInfo { id: attachment.id.clone(), name: attachment.name.clone(), kind: attachment.kind.clone(), mime: attachment.mime.clone(), size: attachment.size })
    }

    pub fn fill_page(&mut self, page: &PlannedPage, source: &mut dyn Source) -> Result<()> {
        let page_dir = parent_dir(&page.path).to_string();
        let mut failure: Option<String> = None;
        let rewritten = rewrite_links(&page.body, &mut |link| {
            let target = match link {
                LinkTarget::Wiki(name) => self.index.wiki(name).cloned(),
                LinkTarget::Path(url) => self.index.relative(&page_dir, url).cloned(),
            }?;
            match self.href_for(target, source) {
                Ok(href) => Some(href),
                Err(error) => {
                    failure.get_or_insert(error);
                    None
                }
            }
        });
        if let Some(error) = failure {
            return Err(error);
        }
        self.summary.links_resolved += rewritten.resolved;
        self.summary.links_unresolved += rewritten.unresolved;
        if rewritten.text.trim().is_empty() {
            return Ok(());
        }
        let doc = markdown_to_doc(&rewritten.text, &|id| self.attachment_info(id.strip_prefix("attachment:").unwrap_or(id)));
        let content = doc.to_string();
        if content.len() > MAX_PAGE_BYTES {
            self.summary.skipped += 1;
            return Ok(());
        }
        self.locked()?.save_page(page.node_id, &content)
    }
}
