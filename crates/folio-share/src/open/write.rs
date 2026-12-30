//! Writes what arrived into the notebook. It runs inside one write, so any
//! error takes all of it back.
use super::look::tidy;
use super::save::{Arrived, Target};
use crate::content::{Content, Folder, Item};
use crate::links::point_item_links;
use crate::page::{FileFacts, MISSING, SharePage, swapped_icon};
use folio_store::{Attachment, Node, Store};
use std::collections::BTreeMap;

/// The saved files, by the id they had in the shared document.
type Stored<'a> = BTreeMap<&'a str, Attachment>;

pub(super) fn write_all(store: &Store, target: &Target, arrived: &Arrived) -> Result<Node, String> {
    let stored = save_files(store, target, arrived)?;
    match arrived.content {
        Content::Page(page) => {
            let node = store.create_node(target.space_id, None, "page", arrived.title, None)?;
            write_page(store, &node, page, &stored, &[])
        }
        Content::Folder(folder) => write_folder(store, target, arrived.title, folder, &stored),
    }
}

fn save_files<'a>(store: &Store, target: &Target, arrived: &Arrived<'a>) -> Result<Stored<'a>, String> {
    let mut stored = BTreeMap::new();
    for (id, file) in &arrived.files {
        let bytes = std::fs::read(arrived.waiting.path(file)).map_err(|error| error.to_string())?;
        stored.insert(id.as_str(), store.save_attachment(&bytes, &file.name, &file.mime, target.files_dir)?);
    }
    Ok(stored)
}

/// All items are made first, so that a link can point at a later one. Their
/// text is written after.
fn write_folder(store: &Store, target: &Target, title: &str, folder: &Folder, stored: &Stored) -> Result<Node, String> {
    let made = store.create_node(target.space_id, None, "folder", title, None)?;
    let icon = swapped_icon(&folder.icon, &|id| stored.get(id).map(facts));
    set_icon(store, &made, &icon);
    let mut pages = Vec::new();
    let mut to_write = Vec::new();
    for item in &folder.items {
        match item {
            Item::Page { title, page } => {
                let node = store.create_node(target.space_id, Some(made.id), "page", &tidy(title), None)?;
                pages.push(Some(node.id));
                to_write.push((node, page));
            }
            Item::File { title, icon, file } => {
                pages.push(None);
                // A file that was lost, or never arrived, is left out.
                let Some(saved) = stored.get(file.as_str()).filter(|_| file != MISSING) else { continue };
                let node = store.create_node(target.space_id, Some(made.id), "file", &tidy(title), Some(&saved.id))?;
                set_icon(store, &node, &swapped_icon(icon, &|id| stored.get(id).map(facts)));
            }
        }
    }
    for (node, page) in to_write {
        write_page(store, &node, page, stored, &pages)?;
    }
    store.get_node(made.id)
}

fn write_page(store: &Store, node: &Node, page: &SharePage, stored: &Stored, pages: &[Option<i64>]) -> Result<Node, String> {
    let mut page = page.clone();
    page.swap_files(|id| stored.get(id).map(facts));
    point_item_links(&mut page.doc, pages);
    set_icon(store, node, &page.icon);
    store.save_page(node.id, &page.doc.to_string())?;
    store.set_layout(node.id, &page.layout.to_string())
}

/// An icon this version does not know is left out, the rest is kept.
fn set_icon(store: &Store, node: &Node, icon: &str) {
    let _ = store.rename_node(node.id, &node.title, icon);
}

fn facts(file: &Attachment) -> FileFacts {
    FileFacts { id: file.id.clone(), name: file.name.clone(), mime: file.mime.clone(), size: file.size as u64, kind: file.kind.clone() }
}
