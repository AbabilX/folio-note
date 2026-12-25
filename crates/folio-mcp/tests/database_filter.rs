mod common;

use common::databases::{row, row_line, tracker};
use common::{Folio, first_number};
use serde_json::{Value, json};

struct Sample {
    folio: Folio,
    database: i64,
    low: i64,
    high: i64,
    bare: i64,
}

fn sample() -> Sample {
    let mut folio = Folio::started();
    let database = tracker(&mut folio);
    let low = row(&mut folio, database, "বাজার", json!({"Priority": "Low", "Points": 9, "Labels": ["ui"], "Note": "100% done",
        "Status": "todo", "Date": "2026-01-05", "Tags": ["home"], "Link": "https://a.example/x"}));
    let high = row(&mut folio, database, "Server", json!({"Priority": "High", "Points": 10, "Labels": ["ui", "rust"], "Shipped": true,
        "Status": "done", "Date": "2026-03-01", "Tags": ["work"]}));
    let bare = row(&mut folio, database, "Empty", json!({}));
    Sample { folio, database, low, high, bare }
}

impl Sample {
    fn read(&mut self, mut arguments: Value) -> String {
        arguments["database_id"] = json!(self.database);
        self.folio.ok("read_database", arguments)
    }

    fn refused(&mut self, mut arguments: Value) -> String {
        arguments["database_id"] = json!(self.database);
        self.folio.refused("read_database", arguments)
    }

    fn matching(&mut self, field: &str, op: &str, value: Value) -> Vec<i64> {
        let mut condition = json!({"field": field, "op": op});
        if !value.is_null() {
            condition["value"] = value;
        }
        ids(&self.read(json!({"where": [condition]})))
    }
}

fn ids(text: &str) -> Vec<i64> {
    let lines = text.lines().filter_map(|line| line.strip_prefix("| "));
    lines.filter_map(|line| line.split(' ').next()?.parse().ok()).collect()
}

#[test]
fn every_kind_of_field_can_be_filtered() {
    let mut s = sample();
    let (low, high, bare) = (s.low, s.high, s.bare);
    let cases: [(&str, &str, Value, Vec<i64>); 16] = [
        ("priority", "is", json!("high"), vec![high]),
        ("Priority", "is_not", json!("HIGH"), vec![low, bare]),
        ("Labels", "contains", json!("Rust"), vec![high]),
        ("Points", "gt", json!(9), vec![high]),
        ("Points", "lte", json!("9.0"), vec![low]),
        ("Shipped", "is", json!(true), vec![high]),
        ("Shipped", "is", json!(false), vec![low, bare]),
        ("Note", "contains", json!("100%"), vec![low]),
        ("Note", "empty", Value::Null, vec![high, bare]),
        ("Title", "is", json!("বাজার"), vec![low]),
        ("Status", "not_empty", Value::Null, vec![low, high]),
        ("Date", "gte", json!("2026-02-01"), vec![high]),
        ("Date", "lt", json!("2026-02-01"), vec![low]),
        ("Tags", "is", json!("WORK"), vec![high]),
        ("Link", "contains", json!("a.example"), vec![low]),
        ("Link", "empty", Value::Null, vec![high, bare]),
    ];
    for (field, op, value, expected) in cases {
        assert_eq!(s.matching(field, op, value.clone()), expected, "{field} {op} {value}");
    }
}

#[test]
fn all_conditions_must_hold_and_the_count_is_said() {
    let mut s = sample();
    let text = s.read(json!({"where": [
        {"field": "Labels", "op": "contains", "value": "ui"},
        {"field": "Points", "op": "gt", "value": 9}
    ]}));
    assert!(text.contains("1 of 3 rows match"), "{text}");
    assert_eq!(ids(&text), [s.high]);
    let none = s.read(json!({"where": [{"field": "Points", "op": "gt", "value": 99}]}));
    assert!(none.contains("0 of 3 rows match"), "{none}");
}

#[test]
fn sort_puts_empty_last_and_pages_after_it() {
    let mut s = sample();
    let (low, high, bare) = (s.low, s.high, s.bare);
    let up = s.read(json!({"sort": {"field": "Points"}}));
    assert_eq!(ids(&up), [low, high, bare]);
    let down = s.read(json!({"sort": {"field": "Points", "descending": true}}));
    assert_eq!(ids(&down), [high, low, bare]);
    let page = s.read(json!({"sort": {"field": "Date", "descending": true}, "offset": 1, "limit": 1}));
    assert_eq!(ids(&page), [low]);
}

#[test]
fn columns_choose_what_is_shown() {
    let mut s = sample();
    let text = s.read(json!({"columns": ["Points", "status"]}));
    assert!(text.contains("| page | Title | Points | Status |"), "{text}");
    assert_eq!(row_line(&text, s.low), format!("| {} | বাজার | 9 | todo |", s.low));
}

#[test]
fn mistakes_are_refused_with_the_valid_names() {
    let mut s = sample();
    let cases = [
        (json!({"where": [{"field": "Nope", "op": "is", "value": "x"}]}), "Priority"),
        (json!({"where": [{"field": "Points", "op": "near", "value": 1}]}), "gte"),
        (json!({"where": [{"field": "Points", "op": "gt", "value": "NaN"}]}), "number"),
        (json!({"where": [{"field": "Points", "op": "contains", "value": "1"}]}), "is_not"),
        (json!({"where": [{"field": "Note", "op": "gt", "value": "1"}]}), "contains"),
        (json!({"where": [{"field": "Date", "op": "gt", "value": "soon"}]}), "YYYY-MM-DD"),
        (json!({"where": [{"field": "Priority", "op": "is", "value": "Urgent"}]}), "Low, High"),
        (json!({"where": [{"field": "Status", "op": "is", "value": "later"}]}), "todo, doing, done"),
        (json!({"where": [{"field": "Shipped", "op": "is", "value": "maybe"}]}), "true or false"),
        (json!({"where": [{"field": "Note", "op": "empty", "value": "x"}]}), "no value"),
        (json!({"where": [{"field": "Note", "op": "is"}]}), "value"),
        (json!({"where": [{"field": "Note", "operator": "is"}]}), "field, op, value"),
        (json!({"where": {"field": "Note"}}), "list"),
        (json!({"where": vec![json!({"field": "Note", "op": "empty"}); 10_000]}), "at most"),
        (json!({"sort": {"field": "Nope"}}), "Priority"),
        (json!({"sort": {"field": "Points", "order": "desc"}}), "descending"),
        (json!({"where": [{"field": "Note", "op": "is", "value": "x".repeat(100_000)}]}), "2000 characters"),
        (json!({"columns": ["Nope"]}), "Priority"),
        (json!({"columns": "Points"}), "list"),
    ];
    for (arguments, needle) in cases {
        let message = s.refused(arguments.clone());
        assert!(message.contains(needle), "{needle} not in {message}");
    }
}

#[test]
fn huge_offsets_and_limits_are_safe() {
    let mut s = sample();
    let text = s.read(json!({"offset": i64::MAX, "limit": i64::MAX, "where": []}));
    assert!(text.contains("past the last row"), "{text}");
    let number = first_number(&s.read(json!({"where": [{"field": "Points", "op": "lt", "value": 1e308}]})));
    assert_eq!(number, s.database);
}
