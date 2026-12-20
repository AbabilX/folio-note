mod common;

use common::{Notes, fresh_dir};
use folio_backup::auto::{AUTO_PREFIX, AutoSettings, KEEP_AUTO_BACKUPS, load_settings, run_if_due, save_settings};
use folio_backup::auto::run_now_if_due;
use folio_backup::{backup_file_name, local_now_seconds};

const DAY: i64 = 86_400;
const START: i64 = 1_782_000_000;

fn settings(folder: &std::path::Path, enabled: bool) -> AutoSettings {
    AutoSettings { enabled, folder: folder.to_string_lossy().into_owned() }
}

fn zip_count(folder: &std::path::Path) -> usize {
    std::fs::read_dir(folder).unwrap().filter(|entry| entry.as_ref().unwrap().file_name().to_string_lossy().ends_with(".zip")).count()
}

#[test]
fn off_by_default() {
    assert!(!AutoSettings::default().enabled);
    let missing = fresh_dir("settings").join("nothing.json");
    assert_eq!(load_settings(&missing), AutoSettings::default());
}

#[test]
fn settings_survive_a_save_and_bad_files_fall_back_to_off() {
    let dir = fresh_dir("settings-file");
    let file = dir.join("backup-settings.json");
    let wanted = settings(&dir, true);
    save_settings(&file, &wanted).unwrap();
    assert_eq!(load_settings(&file), wanted);
    std::fs::write(&file, "{ broken").unwrap();
    assert_eq!(load_settings(&file), AutoSettings::default());
}

#[test]
fn nothing_happens_while_the_setting_is_off() {
    let notes = Notes::new();
    let folder = fresh_dir("off");
    assert!(run_if_due(&notes.store, &notes.files_dir, &notes.work_dir, &settings(&folder, false), START).unwrap().is_none());
    assert_eq!(zip_count(&folder), 0);
}

#[test]
fn a_missing_folder_is_skipped_quietly() {
    let notes = Notes::new();
    let gone = fresh_dir("gone").join("deleted");
    assert!(run_if_due(&notes.store, &notes.files_dir, &notes.work_dir, &settings(&gone, true), START).unwrap().is_none());
}

#[test]
fn it_backs_up_when_due_and_waits_a_week_after() {
    let notes = Notes::new();
    let folder = fresh_dir("weekly");
    let run = |now| run_if_due(&notes.store, &notes.files_dir, &notes.work_dir, &settings(&folder, true), now).unwrap();
    assert!(run(START).is_some());
    assert!(run(START + 6 * DAY).is_none());
    assert!(run(START + 7 * DAY).is_some());
    assert_eq!(zip_count(&folder), 2);
}

#[test]
fn only_the_newest_five_of_our_backups_are_kept() {
    let notes = Notes::new();
    let folder = fresh_dir("rotation");
    std::fs::write(folder.join("my-own-notes.zip"), b"mine").unwrap();
    for week in 0..8 {
        let now = START + week * 7 * DAY;
        run_if_due(&notes.store, &notes.files_dir, &notes.work_dir, &settings(&folder, true), now).unwrap();
    }
    let ours: Vec<String> = std::fs::read_dir(&folder)
        .unwrap()
        .map(|entry| entry.unwrap().file_name().to_string_lossy().into_owned())
        .filter(|name| name.starts_with(AUTO_PREFIX))
        .collect();
    assert_eq!(ours.len(), KEEP_AUTO_BACKUPS);
    assert!(ours.contains(&backup_file_name(AUTO_PREFIX, START + 7 * 7 * DAY)));
    assert!(!ours.contains(&backup_file_name(AUTO_PREFIX, START)));
    assert!(folder.join("my-own-notes.zip").exists());
}

#[test]
fn the_automatic_backup_is_named_with_local_time_and_waits_a_week_after() {
    let notes = Notes::new();
    let folder = fresh_dir("local-name");
    let run = || run_now_if_due(&notes.store, &notes.files_dir, &notes.work_dir, &settings(&folder, true)).unwrap();
    let before = local_now_seconds();
    let made = run().unwrap();
    let after = local_now_seconds();
    let possible: Vec<String> = (before..=after).map(|second| backup_file_name(AUTO_PREFIX, second)).collect();
    let name = made.file_name().unwrap().to_string_lossy().into_owned();
    assert!(possible.contains(&name), "{name}");
    assert!(run().is_none());
}
