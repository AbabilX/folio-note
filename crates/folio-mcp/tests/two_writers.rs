mod common;

use common::{Folio, first_number};
use serde_json::json;

const WRITES: usize = 40;

fn page_with(folio: &mut Folio, title: &str) -> i64 {
    let space = folio.home_space();
    first_number(&folio.ok("create_page", json!({"space_id": space, "title": title, "markdown": "start"})))
}

fn missing_lines(folio: &mut Folio, page: i64, names: &[&str]) -> Vec<String> {
    let text = folio.ok("read_page", json!({"page_id": page, "numbered": false}));
    let lines: Vec<&str> = text.lines().collect();
    let wanted = names.iter().flat_map(|name| (0..WRITES).map(move |number| format!("{name}{number}.")));
    wanted.filter(|line| !lines.contains(&line.as_str())).collect()
}

#[test]
fn two_agents_appending_at_once_lose_nothing() {
    let mut first = Folio::started();
    let mut second = first.second_agent();
    let page = page_with(&mut first, "Shared");
    std::thread::scope(|scope| {
        for (agent, name) in [(&mut first, "A"), (&mut second, "B")] {
            scope.spawn(move || {
                for number in 0..WRITES {
                    agent.ok("append_to_page", json!({"page_id": page, "markdown": format!("{name}{number}.")}));
                }
            });
        }
    });
    assert_eq!(missing_lines(&mut first, page, &["A", "B"]), Vec::<String>::new());
}

#[test]
fn appending_never_erases_a_line_another_agent_inserted() {
    let mut first = Folio::started();
    let mut second = first.second_agent();
    let page = page_with(&mut first, "Mixed");
    let inserted = std::thread::scope(|scope| {
        scope.spawn(|| {
            for number in 0..WRITES {
                first.ok("append_to_page", json!({"page_id": page, "markdown": format!("A{number}.")}));
            }
        });
        let inserts = scope.spawn(|| {
            let insert = |number: &usize| !second.call("insert_lines", json!({"page_id": page, "after_line": 0, "markdown": format!("B{number}.\n")})).1;
            (0..WRITES).filter(insert).map(|number| format!("B{number}.")).collect::<Vec<_>>()
        });
        inserts.join().unwrap()
    });
    let missing = missing_lines(&mut first, page, &["A", "B"]);
    let lost: Vec<&String> = missing.iter().filter(|line| line.starts_with('A') || inserted.contains(line)).collect();
    assert!(lost.is_empty(), "these writes said ok but are gone: {lost:?}");
}

#[test]
fn two_agents_attaching_at_once_lose_nothing() {
    let mut first = Folio::started();
    let mut second = first.second_agent();
    let page = page_with(&mut first, "Files");
    let source = std::env::temp_dir().join(format!("folio-two-writers-{}", std::process::id()));
    std::fs::create_dir_all(&source).unwrap();
    for name in ["A", "B"] {
        for number in 0..WRITES {
            std::fs::write(source.join(format!("{name}{number}.txt")), format!("{name}{number}")).unwrap();
        }
    }
    let folder = &source;
    std::thread::scope(|scope| {
        for (agent, name) in [(&mut first, "A"), (&mut second, "B")] {
            scope.spawn(move || {
                for number in 0..WRITES {
                    agent.ok("attach_file", json!({"page_id": page, "path": folder.join(format!("{name}{number}.txt"))}));
                }
            });
        }
    });
    let text = first.ok("read_page", json!({"page_id": page}));
    assert_eq!(text.matches("](attachment:").count(), WRITES * 2);
    std::fs::remove_dir_all(&source).unwrap();
}

#[test]
fn a_stale_revision_is_refused_by_whole_page_writes() {
    let mut folio = Folio::started();
    let page = page_with(&mut folio, "Stale");
    for tool in ["update_page", "append_to_page"] {
        let refusal = folio.refused(tool, json!({"page_id": page, "markdown": "new", "if_revision": "000000000000"}));
        assert!(refusal.contains("changed since you read it"), "{tool}: {refusal}");
    }
    let text = folio.ok("read_page", json!({"page_id": page, "numbered": false}));
    assert!(text.contains("start") && !text.contains("new"), "{text}");
    let revision = text.split("revision ").nth(1).unwrap()[..12].to_string();
    folio.ok("update_page", json!({"page_id": page, "markdown": "new", "if_revision": revision}));
}
