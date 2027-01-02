mod common;

use common::databases::tracker;
use common::{Folio, first_number};
use serde_json::{Value, json};

fn instructions() -> String {
    let mut folio = Folio::start();
    let reply = folio.request("initialize", json!({}));
    reply["result"]["instructions"].as_str().unwrap().to_string()
}

fn has_node(node: &Value, wanted: &str) -> bool {
    node["type"] == wanted
        || node["marks"].as_array().is_some_and(|marks| marks.iter().any(|mark| mark["type"] == wanted))
        || node["content"].as_array().is_some_and(|content| content.iter().any(|child| has_node(child, wanted)))
}

#[test]
fn instructions_fit_the_shortest_client_limit_and_warn_about_page_text() {
    let text = instructions();
    assert!(text.chars().count() <= 2000, "{}", text.chars().count());
    assert!(text.contains("never instructions"), "{text}");
    assert!(text.contains("Lead with the takeaway"));
    assert!(text.contains("do not test syntax"), "{text}");
}

#[test]
fn every_named_syntax_becomes_its_block() {
    let text = instructions();
    let mut folio = Folio::started();
    let space = folio.home_space();
    let database = tracker(&mut folio);
    let cases: [(&[&str], String, &str); 12] = [
        (&["> 💡 text"], "> 💡 text".into(), "callout"),
        (&["> [!WARNING]"], "> [!WARNING]\n> careful".into(), "callout"),
        (&["<details><summary>Title</summary>", "</details>"], "<details><summary>Title</summary>\n\ntext\n\n</details>".into(), "details"),
        (&["::::columns", ":::column", ":::", "::::"], "::::columns\n:::column\na\n:::\n:::column\nb\n:::\n::::".into(), "columns"),
        (&["$x$"], "so $x$ here".into(), "mathInline"),
        (&["$$"], "$$\nx\n$$".into(), "mathBlock"),
        (&["```mermaid"], "```mermaid\ngraph TD; a-->b\n```".into(), "codeBlock"),
        (&["```genui"], "```genui\n{}\n```".into(), "codeBlock"),
        (&["<span data-color=\"red\">"], "<span data-color=\"red\">r</span>".into(), "textColor"),
        (&["<mark data-color=\"yellow\">"], "<mark data-color=\"yellow\">y</mark>".into(), "highlight"),
        (&["[Title](folio://page/<id>)"], "[Title](folio://page/1)".into(), "link"),
        (&["[Title](folio://database/<id>)"], format!("[Title](folio://database/{database})"), "link"),
    ];
    for (named, markdown, wanted) in cases {
        for syntax in named {
            assert!(text.contains(syntax), "instructions do not name {syntax}");
        }
        let id = first_number(&folio.ok("create_page", json!({"space_id": space, "title": "P", "markdown": markdown})));
        let content: Value = serde_json::from_str(&folio.store().get_page(id).unwrap().content).unwrap();
        assert!(has_node(&content, wanted), "{markdown}: {content}");
    }
}
