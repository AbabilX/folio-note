use crate::names::{clean_file_name, clean_name, is_markdown};
use crate::paths::{file_name, parent_dir};
use std::collections::{BTreeMap, BTreeSet};

pub const MAX_LEVEL: usize = 8;

#[derive(Debug, Clone, Copy, PartialEq)]
pub enum ItemKind {
    Folder,
    Page,
    File,
}

#[derive(Debug, Clone)]
pub struct Item {
    pub kind: ItemKind,
    pub title: String,
    pub source: Option<String>,
    pub parent: Option<usize>,
}

#[derive(Default)]
struct Folder {
    folders: BTreeSet<String>,
    files: Vec<String>,
}

type Tree = BTreeMap<String, Folder>;

fn build_tree(paths: &[String]) -> Tree {
    let mut tree = Tree::new();
    tree.entry(String::new()).or_default();
    for path in paths {
        tree.entry(parent_dir(path).to_string()).or_default().files.push(path.clone());
        let mut dir = parent_dir(path);
        while !dir.is_empty() {
            let above = parent_dir(dir);
            let newly_added = tree.entry(above.to_string()).or_default().folders.insert(dir.to_string());
            tree.entry(dir.to_string()).or_default();
            if !newly_added {
                break;
            }
            dir = above;
        }
    }
    tree
}

fn page_folder(path: &str) -> &str {
    path.rsplit_once('.').map(|(stem, _)| stem).unwrap_or(path)
}

struct Planner {
    tree: Tree,
    items: Vec<Item>,
}

impl Planner {
    fn push(&mut self, kind: ItemKind, title: String, source: Option<String>, parent: Option<usize>) -> usize {
        self.items.push(Item { kind, title, source, parent });
        self.items.len() - 1
    }

    fn children_place(&self, own: usize, parent: Option<usize>, level: usize) -> (Option<usize>, usize) {
        if level < MAX_LEVEL { (Some(own), level + 1) } else { (parent, level) }
    }

    fn walk(&mut self, dir: &str, parent: Option<usize>, level: usize) {
        let Some(folder) = self.tree.get(dir) else { return };
        let (folders, mut files) = (folder.folders.clone(), folder.files.clone());
        files.sort();
        let (pages, others): (Vec<String>, Vec<String>) = files.into_iter().partition(|path| is_markdown(path));
        let merged: BTreeSet<&str> = pages.iter().map(|path| page_folder(path)).filter(|stem| folders.contains(*stem)).collect();
        for sub in folders.iter().filter(|sub| !merged.contains(sub.as_str())) {
            if level < MAX_LEVEL {
                let own = self.push(ItemKind::Folder, clean_name(file_name(sub)), None, parent);
                self.walk(sub, Some(own), level + 1);
            } else {
                self.walk(sub, parent, level);
            }
        }
        for page in &pages {
            let own = self.push(ItemKind::Page, clean_name(file_name(page)), Some(page.clone()), parent);
            if merged.contains(page_folder(page)) {
                let (inner_parent, inner_level) = self.children_place(own, parent, level);
                self.walk(page_folder(page), inner_parent, inner_level);
            }
        }
        for file in others {
            self.push(ItemKind::File, clean_file_name(file_name(&file)), Some(file), parent);
        }
    }
}

pub fn build_plan(paths: &[String]) -> Vec<Item> {
    let mut planner = Planner { tree: build_tree(paths), items: Vec::new() };
    planner.walk("", None, 1);
    planner.items
}
