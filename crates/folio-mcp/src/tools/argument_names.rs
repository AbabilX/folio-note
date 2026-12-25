use serde_json::{Map, Value};
use std::borrow::Cow;

pub struct OtherNames {
    real: &'static [&'static str],
    pub others: &'static [&'static str],
}

pub const BODY_NAMES: OtherNames = OtherNames {
    real: &["markdown", "new_markdown", "content"],
    others: &["content", "body", "text", "new_text", "new_content", "markdown", "new_markdown"],
};

const OTHER_NAMES: [OtherNames; 7] = [
    BODY_NAMES,
    OtherNames { real: &["title", "name"], others: &["new_title", "name", "new_name", "title"] },
    OtherNames { real: &["page_id", "node_id", "database_id", "template_id"], others: &["id", "page_id", "node_id", "file_id"] },
    OtherNames { real: &["parent_id"], others: &["parent", "folder_id"] },
    OtherNames { real: &["if_revision"], others: &["revision"] },
    OtherNames { real: &["find"], others: &["old_text", "old_string"] },
    OtherNames { real: &["replace"], others: &["new_text", "new_string"] },
];

fn accepts_null(property: &Value) -> bool {
    property["type"].as_array().is_some_and(|kinds| kinds.iter().any(|kind| kind == "null"))
}

pub fn is_given(arguments: &Map<String, Value>, key: &str, property: &Value) -> bool {
    arguments.get(key).is_some_and(|value| !value.is_null() || accepts_null(property))
}

pub fn only_real_name<'a>(names: &OtherNames, properties: &'a Map<String, Value>) -> Option<(&'a str, &'a Value)> {
    let mut taken = names.real.iter().filter_map(|name| properties.get_key_value(*name));
    let first = taken.next()?;
    taken.next().is_none().then_some((first.0.as_str(), first.1))
}

fn rename_for(names: &OtherNames, arguments: &Map<String, Value>, properties: &Map<String, Value>) -> Option<(&'static str, String)> {
    let (real, property) = only_real_name(names, properties)?;
    if is_given(arguments, real, property) {
        return None;
    }
    let mut sent = names.others.iter().filter(|other| !properties.contains_key(**other) && is_given(arguments, other, property));
    let other = *sent.next()?;
    sent.next().is_none().then(|| (other, real.to_string()))
}

fn node_rename(arguments: &Map<String, Value>, properties: &Map<String, Value>) -> Option<(&'static str, String)> {
    let takes_either = properties.contains_key("page_id") && !properties.contains_key("attachment_id");
    let node = properties.get("node_id").filter(|_| takes_either)?;
    if ["page_id", "node_id"].iter().any(|real| is_given(arguments, real, node)) {
        return None;
    }
    let mut sent = ["id", "file_id"].into_iter().filter(|other| is_given(arguments, other, node));
    let other = sent.next()?;
    sent.next().is_none().then(|| (other, "node_id".to_string()))
}

fn renames(arguments: &Map<String, Value>, properties: &Map<String, Value>) -> Vec<(&'static str, String)> {
    let listed = OTHER_NAMES.iter().filter_map(|names| rename_for(names, arguments, properties));
    listed.chain(node_rename(arguments, properties)).collect()
}

fn rename(arguments: &mut Map<String, Value>, properties: &Map<String, Value>) {
    for (other, real) in renames(arguments, properties) {
        if let Some(value) = arguments.remove(other) {
            arguments.insert(real, value);
        }
    }
}

fn rename_edits(arguments: &mut Map<String, Value>, properties: &Map<String, Value>) {
    let Some(item_properties) = properties.get("edits").and_then(|edits| edits["items"]["properties"].as_object()) else {
        return;
    };
    let Some(edits) = arguments.get_mut("edits").and_then(Value::as_array_mut) else {
        return;
    };
    for edit in edits.iter_mut().filter_map(Value::as_object_mut) {
        rename(edit, item_properties);
    }
}

pub fn with_real_names<'a>(arguments: &'a Value, properties: &Map<String, Value>) -> Cow<'a, Value> {
    let Some(sent) = arguments.as_object() else {
        return Cow::Borrowed(arguments);
    };
    if sent.keys().all(|key| properties.contains_key(key)) && !sent.contains_key("edits") {
        return Cow::Borrowed(arguments);
    }
    let mut renamed = sent.clone();
    rename(&mut renamed, properties);
    rename_edits(&mut renamed, properties);
    Cow::Owned(Value::Object(renamed))
}

#[cfg(test)]
mod tests {
    use super::with_real_names;
    use serde_json::{Map, Value, json};

    #[test]
    fn real_names_pass_through_unchanged_for_every_tool() {
        for tool in super::super::definitions() {
            let properties = tool["inputSchema"]["properties"].as_object().unwrap();
            let mut arguments: Map<String, Value> = properties.keys().map(|key| (key.clone(), json!(key))).collect();
            if properties.contains_key("edits") {
                arguments.insert("edits".to_string(), json!([{ "find": "a", "replace": "b" }]));
            }
            let sent = Value::Object(arguments);
            assert_eq!(*with_real_names(&sent, properties), sent, "{}", tool["name"]);
        }
    }

    #[test]
    fn no_other_name_is_ever_moved_onto_a_name_the_tool_does_not_have() {
        let properties = json!({ "database_id": {}, "new_name": {} });
        let sent = json!({ "content": "x", "new_name": "n", "page_id": 3 });
        let renamed = with_real_names(&sent, properties.as_object().unwrap());
        assert_eq!(*renamed, json!({ "content": "x", "new_name": "n", "database_id": 3 }));
    }
}
