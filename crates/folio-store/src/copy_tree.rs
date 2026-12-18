use std::fs;
use std::io;
use std::path::Path;

pub fn copy_without_links(source: &Path, target: &Path) -> io::Result<()> {
    let info = fs::symlink_metadata(source)?;
    if info.is_dir() {
        fs::create_dir_all(target)?;
        for entry in fs::read_dir(source)? {
            let entry = entry?;
            copy_without_links(&entry.path(), &target.join(entry.file_name()))?;
        }
        return fs::set_permissions(target, info.permissions());
    }
    if info.is_file() {
        fs::copy(source, target)?;
    }
    Ok(())
}

pub fn move_into(source: &Path, target: &Path) -> io::Result<()> {
    if fs::symlink_metadata(target).is_err() {
        return fs::rename(source, target);
    }
    let both_folders = fs::symlink_metadata(source)?.is_dir() && fs::symlink_metadata(target)?.is_dir();
    if both_folders {
        for entry in fs::read_dir(source)? {
            let entry = entry?;
            move_into(&entry.path(), &target.join(entry.file_name()))?;
        }
    }
    Ok(())
}
