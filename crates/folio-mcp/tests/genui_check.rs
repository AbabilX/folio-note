mod common;

use common::{Folio, first_number};
use serde_json::{Value, json};

fn bars(items: Value) -> Value {
    json!({"version": 1, "type": "bars", "title": "কাজ", "items": items})
}

fn said_for(folio: &mut Folio, body: &str) -> String {
    let space = folio.home_space();
    folio.ok("create_page", json!({"space_id": space, "title": "P", "markdown": format!("```genui\n{body}\n```")}))
}

#[test]
fn good_widgets_are_not_reported() {
    let mut folio = Folio::started();
    let item = json!([{"label": "a", "value": 1.5}]);
    let table = json!({"version": 1, "type": "table", "title": "T", "columns": ["A", "B"], "rows": [["x", -2]]});
    let good = [
        bars(item.clone()),
        table.clone(),
        json!({"version": 1, "type": "comparison", "title": "T", "items": [{"label": "a", "value": 1, "previous": 0}]}),
        json!({"version": 1, "type": "metrics", "title": "T", "items": [{"label": "a", "value": "12 tk"}]}),
        json!({"version": 1, "type": "dashboard", "title": "T", "widgets": [bars(item), table]}),
    ];
    for widget in good {
        let said = said_for(&mut folio, &widget.to_string());
        assert!(!said.contains("Check:"), "{widget}: {said}");
    }
}

#[test]
fn broken_widgets_are_reported_to_the_agent() {
    let mut folio = Folio::started();
    let item = json!({"label": "a", "value": 1});
    let good = bars(json!([item]));
    let mut extra = good.clone();
    extra["colour"] = json!("red");
    let bad = [
        "{oops".to_string(),
        "null".to_string(),
        extra.to_string(),
        bars(json!([])).to_string(),
        bars(json!([{"label": "a", "value": -1}])).to_string(),
        bars(json!([{"label": "a", "value": "5"}])).to_string(),
        bars(json!(vec![item; 101])).to_string(),
        json!({"version": 1, "type": "radar", "title": "T", "items": []}).to_string(),
        json!({"version": 1, "type": "table", "title": "T", "columns": ["A"], "rows": [[1, 2]]}).to_string(),
        json!({"version": 1, "type": "dashboard", "title": "T", "widgets": [{"version": 1, "type": "dashboard", "title": "T", "widgets": [good]}]}).to_string(),
    ];
    for body in bad {
        let said = said_for(&mut folio, &body);
        assert_eq!(said.matches("Check: a genui block").count(), 1, "{body}: {said}");
    }
}

#[test]
fn old_broken_widgets_and_other_code_are_not_reported_again() {
    let mut folio = Folio::started();
    let said = said_for(&mut folio, "{oops");
    let id = first_number(&said);
    let said = folio.ok("append_to_page", json!({"page_id": id, "markdown": "```json\n{oops\n```"}));
    assert!(!said.contains("Check:"), "{said}");
    let said = folio.ok("append_to_page", json!({"page_id": id, "markdown": "```genui\n{new\n```"}));
    assert_eq!(said.matches("Check:").count(), 1, "{said}");
}
