use crate::calendar::Moment;
use crate::template_text::{fill, fill_json};

fn moment() -> Moment<'static> {
    Moment::checked("2026-12-20", "09:05").unwrap()
}

#[test]
fn date_time_and_title_are_replaced_everywhere() {
    let text = "{{title}} on {{date}} at {{time}}; again {{date}}";
    assert_eq!(fill(text, &moment(), "Standup"), "Standup on 2026-12-20 at 09:05; again 2026-12-20");
}

#[test]
fn unknown_placeholders_and_plain_braces_stay_as_written() {
    let text = "{{name}} {date} {{ date }} {{DATE}}";
    assert_eq!(fill(text, &moment(), "T"), text);
}

#[test]
fn a_title_with_quotes_stays_valid_json() {
    let content = r#"{"type":"text","text":"Hi {{title}}"}"#;
    let filled = fill_json(content, &moment(), "Say \"hi\" \\ now");
    let value: serde_json::Value = serde_json::from_str(&filled).unwrap();
    assert_eq!(value["text"], "Hi Say \"hi\" \\ now");
}

#[test]
fn a_title_holding_a_placeholder_is_not_expanded_twice() {
    assert_eq!(fill("{{title}}", &moment(), "{{date}}"), "{{date}}");
}

#[test]
fn bangla_titles_survive() {
    assert_eq!(fill("# {{title}}", &moment(), "সভার নোট"), "# সভার নোট");
}

#[test]
fn moments_must_look_like_a_real_date_and_time() {
    assert!(Moment::checked("2026-02-29", "09:05").is_err());
    assert!(Moment::checked("2028-02-29", "23:59").is_ok());
    assert!(Moment::checked("2026-13-01", "09:05").is_err());
    assert!(Moment::checked("26-12-20", "09:05").is_err());
    assert!(Moment::checked("2026-12-20", "24:00").is_err());
    assert!(Moment::checked("2026-12-20", "9:5").is_err());
    assert!(Moment::checked("2026-12-20\"}", "09:05").is_err());
}

#[test]
fn utc_clock_formats_a_known_instant() {
    let (date, time) = crate::calendar::utc_date_time(1_766_221_500_000);
    assert_eq!((date.as_str(), time.as_str()), ("2025-12-20", "09:05"));
}
