use folio_store::old_data::{OldDataCopy, copy_old_data, old_data_dir_beside};
use std::path::Path;

pub fn bring_over_old_notes(new_dir: &Path) -> Result<(), String> {
    let Some(old_dir) = old_data_dir_beside(new_dir) else {
        return Ok(());
    };
    match copy_old_data(&old_dir, new_dir) {
        Ok(OldDataCopy::Copied) => {
            eprintln!("Folio Note: copied your notes from {} to {}", old_dir.display(), new_dir.display());
            Ok(())
        }
        Ok(OldDataCopy::NotNeeded) => Ok(()),
        Err(error) => {
            eprintln!("Folio Note: {error}");
            Err(error)
        }
    }
}
