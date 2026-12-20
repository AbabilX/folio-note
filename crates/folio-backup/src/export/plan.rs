use super::attachments::split_extension;
use super::names::{UsedNames, safe_name, with_extension_of};
use crate::{Result, locked};
use folio_store::{Node, Store};
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

pub enum Entry {
    Folder(String),
    Page { id: i64, folder: String, file: String },
    File { zip_path: String, source: PathBuf },
}

#[derive(Default)]
pub struct Plan {
    pub entries: Vec<Entry>,
    pub page_paths: HashMap<i64, String>,
    pub spaces: usize,
    pub skipped: usize,
}

type Children = HashMap<Option<i64>, Vec<Node>>;

fn group_by_parent(nodes: Vec<Node>) -> Children {
    let mut children: Children = HashMap::new();
    for node in nodes {
        children.entry(node.parent_id).or_default().push(node);
    }
    children
}

pub struct Planner<'a> {
    store: &'a Mutex<Store>,
    files_dir: &'a Path,
    plan: Plan,
}

impl<'a> Planner<'a> {
    pub fn new(store: &'a Mutex<Store>, files_dir: &'a Path) -> Self {
        Self { store, files_dir, plan: Plan::default() }
    }

    pub fn finish(self) -> Plan {
        self.plan
    }

    pub fn add_space(&mut self, space_id: i64, folder: &str) -> Result<()> {
        let nodes = locked(self.store)?.list_nodes(space_id)?;
        self.plan.entries.push(Entry::Folder(format!("{folder}/")));
        self.plan.spaces += 1;
        self.add_level(&group_by_parent(nodes), None, folder);
        Ok(())
    }

    fn add_level(&mut self, children: &Children, parent: Option<i64>, folder: &str) {
        let mut used = UsedNames::default();
        for node in children.get(&parent).map(Vec::as_slice).unwrap_or_default() {
            match node.kind.as_str() {
                "folder" => {
                    let path = format!("{folder}/{}", used.unique(&safe_name(&node.title), ""));
                    self.plan.entries.push(Entry::Folder(format!("{path}/")));
                    self.add_level(children, Some(node.id), &path);
                }
                "page" => {
                    let file = used.unique(&safe_name(&node.title), ".md");
                    self.plan.page_paths.insert(node.id, format!("{folder}/{file}"));
                    self.plan.entries.push(Entry::Page { id: node.id, folder: folder.to_string(), file: file.clone() });
                    if children.contains_key(&Some(node.id)) {
                        let path = format!("{folder}/{}", used.unique(file.trim_end_matches(".md"), ""));
                        self.plan.entries.push(Entry::Folder(format!("{path}/")));
                        self.add_level(children, Some(node.id), &path);
                    }
                }
                _ => self.add_file(node, folder, &mut used),
            }
        }
    }

    fn add_file(&mut self, node: &Node, folder: &str, used: &mut UsedNames) {
        let attachment = node.attachment_id.as_deref().and_then(|id| locked(self.store).ok()?.get_attachment(id, self.files_dir).ok());
        let Some(attachment) = attachment.filter(|found| Path::new(&found.path).is_file()) else {
            self.plan.skipped += 1;
            return;
        };
        let name = with_extension_of(&node.title, &attachment.name);
        let (stem, extension) = split_extension(&name);
        let file = used.unique(stem, extension);
        self.plan.entries.push(Entry::File { zip_path: format!("{folder}/{file}"), source: PathBuf::from(attachment.path) });
    }
}
