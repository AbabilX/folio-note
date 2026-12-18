use super::new_store;
use crate::SpaceTheme;

fn theme(mode: &str, colors: &[&str], grain: f64, angle: f64) -> SpaceTheme {
    SpaceTheme {
        mode: mode.to_string(),
        colors: colors.iter().map(|color| color.to_string()).collect(),
        grain,
        angle,
    }
}

#[test]
fn a_new_space_has_no_theme_yet() {
    let store = new_store();
    assert_eq!(store.list_spaces().unwrap()[0].theme, "");
}

#[test]
fn saves_a_clean_theme() {
    let store = new_store();
    let id = store.list_spaces().unwrap()[0].id;
    let space = store.set_space_theme(id, &theme("dark", &["#AABBCC", "#112233"], 0.25, 0.5)).unwrap();
    assert_eq!(space.theme, r##"{"mode":"dark","colors":["#aabbcc","#112233"],"grain":0.25,"angle":0.5}"##);
}

#[test]
fn clamps_numbers_into_range() {
    let store = new_store();
    let id = store.list_spaces().unwrap()[0].id;
    let space = store.set_space_theme(id, &theme("auto", &["#000000"], 4.0, f64::NAN)).unwrap();
    assert!(space.theme.contains(r#""grain":1,"angle":0"#));
}

#[test]
fn refuses_bad_themes() {
    let store = new_store();
    let id = store.list_spaces().unwrap()[0].id;
    assert!(store.set_space_theme(id, &theme("neon", &["#000000"], 0.0, 0.0)).is_err());
    assert!(store.set_space_theme(id, &theme("auto", &[], 0.0, 0.0)).is_err());
    assert!(store.set_space_theme(id, &theme("auto", &["#000000"; 4], 0.0, 0.0)).is_err());
    assert!(store.set_space_theme(id, &theme("auto", &["red;}body{x"], 0.0, 0.0)).is_err());
    assert!(store.set_space_theme(id, &theme("auto", &["#12345"], 0.0, 0.0)).is_err());
    assert!(store.set_space_theme(999, &theme("auto", &["#000000"], 0.0, 0.0)).is_err());
    assert_eq!(store.list_spaces().unwrap()[0].theme, "");
}
