use std::path::{Path, PathBuf};

pub fn bundle_from_exe(exe: &Path) -> Option<PathBuf> {
    let macos_dir = exe.parent()?;
    let contents_dir = macos_dir.parent()?;
    let bundle = contents_dir.parent()?;
    let looks_like_bundle = macos_dir.file_name()? == "MacOS"
        && contents_dir.file_name()? == "Contents"
        && bundle.extension()? == "app";
    looks_like_bundle.then(|| bundle.to_path_buf())
}

pub fn backup_path(bundle: &Path) -> Option<PathBuf> {
    let name = bundle.file_name()?.to_str()?;
    Some(bundle.with_file_name(format!(".{name}.previous")))
}

#[cfg(test)]
mod tests {
    use super::{backup_path, bundle_from_exe};
    use std::path::{Path, PathBuf};

    #[test]
    fn finds_the_app_bundle_around_the_binary() {
        let exe = Path::new("/Applications/Folio Note.app/Contents/MacOS/folio-note");
        assert_eq!(bundle_from_exe(exe), Some(PathBuf::from("/Applications/Folio Note.app")));
    }

    #[test]
    fn a_dev_binary_has_no_bundle() {
        assert_eq!(bundle_from_exe(Path::new("/repo/target/debug/folio-note")), None);
        assert_eq!(bundle_from_exe(Path::new("/x/Contents/MacOS/folio-note")), None);
    }

    #[test]
    fn backup_sits_hidden_next_to_the_bundle() {
        let backup = backup_path(Path::new("/Applications/Folio Note.app"));
        assert_eq!(backup, Some(PathBuf::from("/Applications/.Folio Note.app.previous")));
    }
}
