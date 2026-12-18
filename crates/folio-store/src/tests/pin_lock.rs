use super::new_store;

const NOW: i64 = 1_000_000;

#[test]
fn the_lock_is_off_by_default() {
    let status = new_store().lock_status(NOW).unwrap();
    assert!(!status.enabled);
    assert_eq!(status.locked_until, 0);
}

#[test]
fn only_four_ascii_digits_are_a_pin() {
    let store = new_store();
    for bad in ["123", "12345", "12a4", "١٢٣٤", " 1234", ""] {
        assert!(store.set_pin(None, bad, NOW).is_err(), "{bad:?} should be refused");
    }
    assert!(store.set_pin(None, "0007", NOW).unwrap().ok);
    assert!(store.lock_status(NOW).unwrap().enabled);
}

#[test]
fn never_stores_the_pin_itself() {
    let store = new_store();
    store.set_pin(None, "4821", NOW).unwrap();
    assert!(!store.raw_lock_row_contains(b"4821").unwrap());
}

#[test]
fn right_pin_unlocks_and_wrong_pin_does_not() {
    let store = new_store();
    store.set_pin(None, "4821", NOW).unwrap();
    assert!(!store.verify_pin("1111", NOW).unwrap().ok);
    assert!(store.verify_pin("4821", NOW).unwrap().ok);
    assert_eq!(store.lock_status(NOW).unwrap().failed_attempts, 0);
}

#[test]
fn verify_fails_when_the_lock_is_off() {
    assert!(new_store().verify_pin("1234", NOW).is_err());
}

#[test]
fn five_wrong_pins_lock_for_thirty_seconds_then_longer() {
    let store = new_store();
    store.set_pin(None, "4821", NOW).unwrap();
    for _ in 0..4 {
        assert_eq!(store.verify_pin("0000", NOW).unwrap().locked_until, 0);
    }
    assert_eq!(store.verify_pin("0000", NOW).unwrap().locked_until, NOW + 30_000);
    let waiting = store.verify_pin("4821", NOW + 10_000).unwrap();
    assert!(!waiting.ok, "the right PIN must not work while waiting");
    assert_eq!(waiting.locked_until, NOW + 30_000);
    let later = NOW + 30_000;
    assert_eq!(store.verify_pin("0000", later).unwrap().locked_until, later + 60_000);
    let latest = later + 60_000;
    assert_eq!(store.verify_pin("0000", latest).unwrap().locked_until, latest + 300_000);
    assert_eq!(store.lock_status(latest).unwrap().locked_until, latest + 300_000);
}

#[test]
fn the_wait_survives_reopening_the_store() {
    let dir = super::temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("lock.db");
    {
        let store = crate::Store::open(&path).unwrap();
        store.set_pin(None, "4821", NOW).unwrap();
        for _ in 0..5 {
            store.verify_pin("0000", NOW).unwrap();
        }
    }
    let reopened = crate::Store::open(&path).unwrap();
    assert_eq!(reopened.lock_status(NOW).unwrap().locked_until, NOW + 30_000);
}

#[test]
fn changing_the_pin_needs_the_old_one() {
    let store = new_store();
    store.set_pin(None, "4821", NOW).unwrap();
    assert!(store.set_pin(None, "1234", NOW).is_err());
    assert!(!store.set_pin(Some("9999"), "1234", NOW).unwrap().ok);
    assert!(store.set_pin(Some("4821"), "1234", NOW).unwrap().ok);
    assert!(store.verify_pin("1234", NOW).unwrap().ok);
    assert!(!store.verify_pin("4821", NOW).unwrap().ok);
}

#[test]
fn turning_off_needs_the_pin() {
    let store = new_store();
    store.set_pin(None, "4821", NOW).unwrap();
    assert!(!store.disable_lock("0000", NOW).unwrap().ok);
    assert!(store.lock_status(NOW).unwrap().enabled);
    assert!(store.disable_lock("4821", NOW).unwrap().ok);
    assert!(!store.lock_status(NOW).unwrap().enabled);
}

#[test]
fn owner_reset_clears_the_wait_and_can_replace_or_remove_the_pin() {
    let store = new_store();
    store.set_pin(None, "4821", NOW).unwrap();
    for _ in 0..5 {
        store.verify_pin("0000", NOW).unwrap();
    }
    store.clear_failed_attempts().unwrap();
    assert_eq!(store.lock_status(NOW).unwrap().locked_until, 0);
    store.replace_pin_without_old("5555").unwrap();
    assert!(store.verify_pin("5555", NOW).unwrap().ok);
    store.remove_lock().unwrap();
    assert!(!store.lock_status(NOW).unwrap().enabled);
}
