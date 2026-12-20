use crate::stamp::{STAMP_LENGTH, parse_stamp, stamp_text};
use crate::{Result, io_error};
use std::path::Path;

const EXTENSION: &str = ".zip";

pub fn backup_file_name(prefix: &str, seconds: i64) -> String {
    format!("{prefix}-{}{EXTENSION}", stamp_text(seconds))
}

pub(crate) fn name_seconds(prefix: &str, name: &str) -> Option<i64> {
    let stamp = name.strip_prefix(prefix)?.strip_prefix('-')?.strip_suffix(EXTENSION)?;
    if stamp.len() != STAMP_LENGTH {
        return None;
    }
    parse_stamp(stamp)
}

pub(crate) fn our_backups(folder: &Path, prefix: &str) -> Result<Vec<String>> {
    let mut names = Vec::new();
    for entry in std::fs::read_dir(folder).map_err(|error| io_error("read the backup folder", error))? {
        let entry = entry.map_err(|error| io_error("read the backup folder", error))?;
        let is_file = entry.file_type().map(|kind| kind.is_file()).unwrap_or(false);
        let name = entry.file_name().to_string_lossy().into_owned();
        if is_file && name_seconds(prefix, &name).is_some() {
            names.push(name);
        }
    }
    names.sort_unstable_by(|first, second| second.cmp(first));
    Ok(names)
}

pub fn rotate(folder: &Path, prefix: &str, keep: usize) -> Result<usize> {
    let mut removed = 0;
    for name in our_backups(folder, prefix)?.into_iter().skip(keep) {
        if std::fs::remove_file(folder.join(&name)).is_ok() {
            removed += 1;
        }
    }
    Ok(removed)
}

#[cfg(test)]
mod tests {
    use super::{backup_file_name, name_seconds, rotate};

    fn folder(label: &str) -> std::path::PathBuf {
        let dir = std::env::temp_dir().join(format!("folio-backup-rotate-{}-{label}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn names_read_back_to_their_time() {
        let name = backup_file_name("folio-auto-backup", 1_782_039_045);
        assert_eq!(name, "folio-auto-backup-2026-06-21-105045.zip");
        assert_eq!(name_seconds("folio-auto-backup", &name), Some(1_782_039_045));
    }

    #[test]
    fn only_our_exact_pattern_counts() {
        assert_eq!(name_seconds("folio-auto-backup", "folio-backup-2026-06-21-105045.zip"), None);
        assert_eq!(name_seconds("folio-auto-backup", "folio-auto-backup-2026-06-21-105045.zip.bak"), None);
        assert_eq!(name_seconds("folio-auto-backup", "folio-auto-backup-latest.zip"), None);
    }

    #[test]
    fn keeps_the_newest_five_and_leaves_other_files() {
        let dir = folder("keep");
        for day in 1..=8 {
            std::fs::write(dir.join(format!("folio-auto-backup-2026-06-0{day}-120000.zip")), b"x").unwrap();
        }
        std::fs::write(dir.join("holiday-photos.zip"), b"x").unwrap();
        std::fs::write(dir.join("folio-backup-2026-01-01-120000.zip"), b"x").unwrap();
        assert_eq!(rotate(&dir, "folio-auto-backup", 5).unwrap(), 3);
        let mut left: Vec<String> = std::fs::read_dir(&dir).unwrap().map(|entry| entry.unwrap().file_name().to_string_lossy().into_owned()).collect();
        left.sort();
        assert_eq!(left.len(), 7);
        assert!(left.contains(&"holiday-photos.zip".to_string()));
        assert!(left.contains(&"folio-backup-2026-01-01-120000.zip".to_string()));
        assert!(!left.contains(&"folio-auto-backup-2026-06-01-120000.zip".to_string()));
        assert!(left.contains(&"folio-auto-backup-2026-06-08-120000.zip".to_string()));
    }

    #[test]
    fn a_folder_with_our_name_is_never_deleted() {
        let dir = folder("dirs");
        std::fs::create_dir(dir.join("folio-auto-backup-2026-06-01-120000.zip")).unwrap();
        assert_eq!(rotate(&dir, "folio-auto-backup", 0).unwrap(), 0);
    }
}
