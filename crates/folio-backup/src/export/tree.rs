use super::attachments::{PageAttachments, split_extension};
use super::links::{attachment_ids, rewrite_attachment_links};
use super::names::{UsedNames, safe_name, with_extension_of};
use super::ExportSummary;
use crate::zip_out::ZipOut;
use crate::{Result, locked};
use folio_store::{Node, Store};
use std::collections::HashMap;
use std::path::Path;
use std::sync::Mutex;

type Children = HashMap<Option<i64>, Vec<Node>>;

pub struct Walker<'a> {
    store: &'a Mutex<Store>,
    files_dir: &'a Path,
    zip: ZipOut,
    copies: PageAttachments,
    summary: ExportSummary,
}

fn group_by_parent(nodes: Vec<Node>) -> Children {
    let mut children: Children = HashMap::new();
    for node in nodes {
        children.entry(node.parent_id).or_default().push(node);
    }
    children
}

fn page_markdown(content: &str) -> Option<String> {
    if content.trim().is_empty() {
        return Some(String::new());
    }
    let doc = serde_json::from_str(content).ok()?;
    Some(folio_markdown::doc_to_markdown(&doc))
}

fn with_title(title: &str, body: &str) -> String {
    let title = title.trim();
    if title.is_empty() { body.to_string() } else { format!("# {title}\n\n{body}") }
}

impl<'a> Walker<'a> {
    pub fn new(store: &'a Mutex<Store>, files_dir: &'a Path, zip: ZipOut) -> Self {
        Self { store, files_dir, zip, copies: PageAttachments::default(), summary: ExportSummary::default() }
    }

    pub fn finish(self) -> Result<ExportSummary> {
        self.zip.finish()?;
        Ok(self.summary)
    }

    pub fn abandon(self) {
        self.zip.abandon();
    }

    pub fn write_space(&mut self, space_id: i64, folder: &str) -> Result<()> {
        let nodes = locked(self.store)?.list_nodes(space_id)?;
        self.zip.add_folder(&format!("{folder}/"))?;
        self.summary.spaces += 1;
        self.write_level(&group_by_parent(nodes), None, folder)
    }

    fn write_level(&mut self, children: &Children, parent: Option<i64>, folder: &str) -> Result<()> {
        let mut used = UsedNames::default();
        for node in children.get(&parent).map(Vec::as_slice).unwrap_or_default() {
            let has_children = children.contains_key(&Some(node.id));
            match node.kind.as_str() {
                "folder" => {
                    let path = format!("{folder}/{}", used.unique(&safe_name(&node.title), ""));
                    self.zip.add_folder(&format!("{path}/"))?;
                    self.write_level(children, Some(node.id), &path)?;
                }
                "page" => {
                    let stem = safe_name(&node.title);
                    let file = used.unique(&stem, ".md");
                    self.write_page(node, folder, &file)?;
                    if has_children {
                        let path = format!("{folder}/{}", used.unique(file.trim_end_matches(".md"), ""));
                        self.zip.add_folder(&format!("{path}/"))?;
                        self.write_level(children, Some(node.id), &path)?;
                    }
                }
                _ => self.write_file(node, folder, &mut used)?,
            }
        }
        Ok(())
    }

    fn write_page(&mut self, node: &Node, folder: &str, file: &str) -> Result<()> {
        let page = locked(self.store)?.get_page(node.id)?;
        let Some(body) = page_markdown(&page.content) else {
            self.summary.skipped += 1;
            return Ok(());
        };
        let mut paths = HashMap::new();
        for id in attachment_ids(&body) {
            if let Some(path) = self.copies.copy_into(self.store, self.files_dir, &mut self.zip, folder, &id)? {
                paths.insert(id, path);
            }
        }
        let text = with_title(&page.title, &rewrite_attachment_links(&body, &paths));
        self.zip.add_bytes(&format!("{folder}/{file}"), text.as_bytes())?;
        self.summary.pages += 1;
        Ok(())
    }

    fn write_file(&mut self, node: &Node, folder: &str, used: &mut UsedNames) -> Result<()> {
        let attachment = node.attachment_id.as_deref().and_then(|id| locked(self.store).ok()?.get_attachment(id, self.files_dir).ok());
        let Some(attachment) = attachment.filter(|found| Path::new(&found.path).is_file()) else {
            self.summary.skipped += 1;
            return Ok(());
        };
        let name = with_extension_of(&node.title, &attachment.name);
        let (stem, extension) = split_extension(&name);
        let file = used.unique(stem, extension);
        self.zip.add_file(&format!("{folder}/{file}"), Path::new(&attachment.path))?;
        self.summary.files += 1;
        Ok(())
    }
}
