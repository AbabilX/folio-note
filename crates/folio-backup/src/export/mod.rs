mod attachments;
mod links;
mod names;
mod page_bundle;
mod page_links;
mod plan;
mod tree;

use crate::zip_out::ZipOut;
use crate::{Result, locked};
use folio_store::Store;
use names::{UsedNames, safe_name};
use std::path::Path;
use std::sync::Mutex;
pub use page_bundle::export_page_bundle;
use plan::Planner;
use tree::Walker;

#[derive(Debug, Default, PartialEq)]
pub struct ExportSummary {
    pub spaces: usize,
    pub pages: usize,
    pub files: usize,
    pub attachments: usize,
    pub skipped: usize,
}

fn write_all_spaces(walker: &mut Walker, store: &Mutex<Store>, files_dir: &Path) -> Result<()> {
    let mut used = UsedNames::default();
    let mut planner = Planner::new(store, files_dir);
    let spaces = locked(store)?.list_spaces()?;
    for space in spaces {
        let folder = used.unique(&safe_name(&space.name), "");
        planner.add_space(space.id, &folder)?;
    }
    walker.write_plan(planner.finish())
}

pub fn export_markdown(store: &Mutex<Store>, files_dir: &Path, out: &Path) -> Result<ExportSummary> {
    let mut walker = Walker::new(store, files_dir, ZipOut::create(out)?);
    match write_all_spaces(&mut walker, store, files_dir) {
        Ok(()) => walker.finish(),
        Err(error) => {
            walker.abandon();
            Err(error)
        }
    }
}
