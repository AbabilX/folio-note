use super::{new_store, temp_dir};

const MISSING_ID: &str = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";

#[test]
fn a_new_database_has_no_profile() {
    assert!(new_store().get_profile().unwrap().is_none());
}

#[test]
fn saves_a_trimmed_name_with_a_bangla_name_too() {
    let store = new_store();
    let profile = store.save_profile("  মুরাদ  ", None).unwrap();
    assert_eq!(profile.name, "মুরাদ");
    assert_eq!(profile.avatar_attachment, None);
    assert!(profile.onboarded_at > 0);
    assert_eq!(store.get_profile().unwrap().unwrap().name, "মুরাদ");
}

#[test]
fn refuses_empty_long_or_control_names() {
    let store = new_store();
    assert!(store.save_profile("   ", None).is_err());
    assert!(store.save_profile(&"a".repeat(41), None).is_err());
    assert!(store.save_profile("bad\nname", None).is_err());
    assert!(store.save_profile(&"ক".repeat(40), None).is_ok());
}

#[test]
fn keeps_the_first_onboarded_time_when_updating() {
    let store = new_store();
    let first = store.save_profile("Ada", None).unwrap();
    let second = store.save_profile("Ada Lovelace", None).unwrap();
    assert_eq!(second.onboarded_at, first.onboarded_at);
    assert_eq!(second.name, "Ada Lovelace");
}

#[test]
fn avatar_must_be_a_saved_image() {
    let store = new_store();
    let dir = temp_dir();
    let text = store.save_attachment(b"hello", "a.txt", "text/plain", &dir).unwrap();
    let image = store.save_attachment(b"\x89PNG fake", "me.png", "image/png", &dir).unwrap();
    assert!(store.save_profile("Ada", Some(MISSING_ID)).is_err());
    assert!(store.save_profile("Ada", Some("../../etc/passwd")).is_err());
    assert!(store.save_profile("Ada", Some(&text.id)).is_err());
    let saved = store.save_profile("Ada", Some(&image.id)).unwrap();
    assert_eq!(saved.avatar_attachment.as_deref(), Some(image.id.as_str()));
}

#[test]
fn can_remove_the_avatar() {
    let store = new_store();
    let image = store.save_attachment(b"\x89PNG fake", "me.png", "image/png", &temp_dir()).unwrap();
    store.save_profile("Ada", Some(&image.id)).unwrap();
    assert_eq!(store.save_profile("Ada", None).unwrap().avatar_attachment, None);
}
