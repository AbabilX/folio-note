mod attachments;
mod links;
mod names;
mod tree;

use crate::zip_out::ZipOut;
use crate::{Result, locked};
use folio_store::Store;
use names::{UsedNames, safe_name};
use std::path::Path;
use std::sync::Mutex;
use tree::Walker;

#[derive(Debug, Default, PartialEq)]
pub struct ExportSummary {
    pub spaces: usize,
    pub pages: usize,
    pub files: usize,
    pub skipped: usize,
}

fn write_all_spaces(walker: &mut Walker, store: &Mutex<Store>) -> Result<()> {
    let mut used = UsedNames::default();
    let spaces = locked(store)?.list_spaces()?;
    for space in spaces {
        let folder = used.unique(&safe_name(&space.name), "");
        walker.write_space(space.id, &folder)?;
    }
    Ok(())
}

pub fn export_markdown(store: &Mutex<Store>, files_dir: &Path, out: &Path) -> Result<ExportSummary> {
    let mut walker = Walker::new(store, files_dir, ZipOut::create(out)?);
    match write_all_spaces(&mut walker, store) {
        Ok(()) => walker.finish(),
        Err(error) => {
            walker.abandon();
            Err(error)
        }
    }
}
