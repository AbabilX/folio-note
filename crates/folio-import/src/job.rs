use crate::front_matter::split_front_matter;
use crate::names::page_title;
use crate::plan::{Item, ItemKind, build_plan};
use crate::resolve::Index;
use crate::source::Source;
use crate::{ImportSummary, ImportTarget, Progress, ProgressFn, Result};
use folio_store::{Attachment, Store};
use std::collections::HashMap;
use std::path::Path;
use std::sync::{Mutex, MutexGuard};

const DEFAULT_SPACE_NAME: &str = "Imported";
const SPACE_ICON: &str = "📥";
const PROGRESS_STEP: usize = 25;
const MAX_MARKDOWN_BYTES: usize = 5 * 1024 * 1024;

pub struct Job<'a> {
    pub store: &'a Mutex<Store>,
    pub files_dir: &'a Path,
    pub space_id: i64,
    new_space: bool,
    created_roots: Vec<i64>,
    created_folders: Vec<i64>,
    pub summary: ImportSummary,
    pub index: Index,
    pub attachments: HashMap<String, Attachment>,
    done: usize,
    total: usize,
}

pub struct PlannedPage {
    pub node_id: i64,
    pub path: String,
    pub body: String,
}

impl<'a> Job<'a> {
    pub fn start(store: &'a Mutex<Store>, files_dir: &'a Path, target: &ImportTarget) -> Result<Self> {
        let locked = store.lock().map_err(|_| "database is busy, try again".to_string())?;
        let (space_id, new_space) = match target.space_id {
            Some(id) => (locked.get_space(id)?.id, false),
            None => {
                let name = target.new_space_name.trim();
                let name = if name.is_empty() { DEFAULT_SPACE_NAME } else { name };
                (locked.add_space(name, SPACE_ICON)?.id, true)
            }
        };
        drop(locked);
        let summary = ImportSummary { space_id, ..ImportSummary::default() };
        Ok(Job { store, files_dir, space_id, new_space, created_roots: Vec::new(), created_folders: Vec::new(), summary, index: Index::default(), attachments: HashMap::new(), done: 0, total: 0 })
    }

    pub fn locked(&self) -> Result<MutexGuard<'a, Store>> {
        self.store.lock().map_err(|_| "database is busy, try again".to_string())
    }

    pub fn step(&mut self, progress: &mut ProgressFn) {
        self.done += 1;
        if self.done.is_multiple_of(PROGRESS_STEP) || self.done == self.total {
            progress(Progress { done: self.done, total: self.total });
        }
    }

    pub fn create(&mut self, parent: Option<i64>, kind: &str, title: &str, attachment_id: Option<&str>) -> Result<i64> {
        let node = self.locked()?.create_node(self.space_id, parent, kind, title, attachment_id)?;
        if parent.is_none() {
            self.created_roots.push(node.id);
        }
        Ok(node.id)
    }

    pub fn run(&mut self, source: &mut dyn Source, mut progress: ProgressFn) -> Result<ImportSummary> {
        let plan = build_plan(source.paths());
        let page_count = plan.iter().filter(|item| item.kind == ItemKind::Page).count();
        self.total = plan.len() + page_count;
        let (node_ids, pages) = self.create_tree(&plan, source, &mut progress)?;
        for page in &pages {
            self.fill_page(page, source)?;
            self.step(&mut progress);
        }
        self.add_loose_files(&plan, &node_ids, source, &mut progress)?;
        self.remove_empty_folders()?;
        progress(Progress { done: self.total, total: self.total });
        self.summary.pages = page_count;
        self.summary.skipped += source.skipped();
        Ok(self.summary.clone())
    }

    fn create_tree(&mut self, plan: &[Item], source: &mut dyn Source, progress: &mut ProgressFn) -> Result<(Vec<Option<i64>>, Vec<PlannedPage>)> {
        let mut node_ids: Vec<Option<i64>> = Vec::with_capacity(plan.len());
        let mut pages = Vec::new();
        for item in plan {
            let parent = item.parent.and_then(|index| node_ids[index]);
            let id = match (item.kind, &item.source) {
                (ItemKind::Folder, _) => {
                    let folder_id = self.create(parent, "folder", &item.title, None)?;
                    self.created_folders.push(folder_id);
                    Some(folder_id)
                }
                (ItemKind::Page, Some(path)) => {
                    let text = self.markdown_text(source.read(path)?);
                    let (front, rest) = split_front_matter(&text);
                    let (title, body) = page_title(rest, &item.title);
                    let node_id = self.create(parent, "page", &title, None)?;
                    self.index.add_page(path, node_id);
                    pages.push(PlannedPage { node_id, path: path.clone(), body: format!("{front}{body}") });
                    Some(node_id)
                }
                (_, Some(path)) => {
                    self.index.add_file(path);
                    None
                }
                (_, None) => None,
            };
            node_ids.push(id);
            self.step(progress);
        }
        Ok((node_ids, pages))
    }

    fn markdown_text(&mut self, bytes: Vec<u8>) -> String {
        if bytes.len() > MAX_MARKDOWN_BYTES {
            self.summary.skipped += 1;
            return String::new();
        }
        String::from_utf8_lossy(&bytes).into_owned()
    }

    fn remove_empty_folders(&mut self) -> Result<()> {
        let store = self.locked()?;
        let nodes = store.list_nodes(self.space_id)?;
        let mut child_counts: HashMap<Option<i64>, usize> = HashMap::new();
        for node in &nodes {
            *child_counts.entry(node.parent_id).or_default() += 1;
        }
        for folder_id in self.created_folders.iter().rev() {
            if child_counts.get(&Some(*folder_id)).copied().unwrap_or(0) > 0 {
                continue;
            }
            let Some(folder) = nodes.iter().find(|node| node.id == *folder_id) else { continue };
            store.delete_node(*folder_id)?;
            if let Some(count) = child_counts.get_mut(&folder.parent_id) {
                *count -= 1;
            }
            self.created_roots.retain(|root| root != folder_id);
        }
        Ok(())
    }

    pub fn undo(&mut self) {
        let Ok(store) = self.locked() else { return };
        if self.new_space {
            let _ = store.delete_space(self.space_id);
            return;
        }
        for id in &self.created_roots {
            let _ = store.trash_node(*id);
        }
    }
}
