use crate::state::{PendingKind, PendingPermission, State};
use folio_agent_protocol::{AgentEvent, PermissionKind, PermissionOption, PermissionRequest, ToolCard, ToolStatus};
use serde_json::{Map, Value, json};

const MAX_QUESTIONS: usize = 16;
const MAX_OPTIONS: usize = 24;
const MAX_ANSWER_BYTES: usize = 16 * 1024;

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct ElicitationChoice {
    pub const_val: String,
    pub label: String,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct ElicitationField {
    pub key: String,
    pub other_key: Option<String>,
    pub question: String,
    pub multi_select: bool,
    pub choices: Vec<ElicitationChoice>,
}

pub enum ElicitationStep {
    Reply(Value),
    Ask(AgentEvent),
}

pub fn decline() -> Value {
    json!({ "action": "decline" })
}

pub fn cancelled() -> Value {
    json!({ "action": "cancel" })
}

fn natural_key(key: &str) -> (&str, u64, &str) {
    let split = key.find(|c: char| c.is_ascii_digit()).unwrap_or(key.len());
    let prefix = &key[..split];
    let rest = &key[split..];
    match rest.parse::<u64>() {
        Ok(num) => (prefix, num, ""),
        Err(_) => (key, u64::MAX, rest),
    }
}

fn parse_choice_list(items: &[Value]) -> Vec<ElicitationChoice> {
    items
        .iter()
        .take(MAX_OPTIONS)
        .filter_map(|entry| {
            let const_val = entry["const"].as_str()?.trim();
            if const_val.is_empty() {
                return None;
            }
            let label = entry["title"].as_str().map(str::trim).filter(|text| !text.is_empty()).unwrap_or(const_val);
            Some(ElicitationChoice { const_val: const_val.to_string(), label: label.to_string() })
        })
        .collect()
}

fn parse_enum_list(items: &[Value]) -> Vec<ElicitationChoice> {
    items
        .iter()
        .take(MAX_OPTIONS)
        .filter_map(|entry| {
            let text = entry.as_str()?.trim();
            if text.is_empty() {
                return None;
            }
            Some(ElicitationChoice { const_val: text.to_string(), label: text.to_string() })
        })
        .collect()
}

fn parse_field(key: &str, prop: &Value, all_props: &Map<String, Value>) -> Option<ElicitationField> {
    let field_type = prop["type"].as_str()?;
    let (multi_select, choices) = match field_type {
        "string" => {
            let list = prop["oneOf"]
                .as_array()
                .map(|items| parse_choice_list(items))
                .or_else(|| prop["enum"].as_array().map(|items| parse_enum_list(items)))
                .unwrap_or_default();
            (false, list)
        }
        "array" => {
            let items = &prop["items"];
            let list = items["anyOf"]
                .as_array()
                .or_else(|| items["oneOf"].as_array())
                .map(|entries| parse_choice_list(entries))
                .or_else(|| items["enum"].as_array().map(|entries| parse_enum_list(entries)))
                .unwrap_or_default();
            (true, list)
        }
        _ => return None,
    };
    if choices.is_empty() {
        return None;
    }
    let question = prop["title"].as_str().map(str::trim).filter(|text| !text.is_empty()).unwrap_or(key).to_string();
    let other_candidate = format!("{key}_other");
    let other_key = all_props
        .get(&other_candidate)
        .filter(|entry| entry["type"].as_str() == Some("string"))
        .map(|_| other_candidate);
    Some(ElicitationField { key: key.to_string(), other_key, question, multi_select, choices })
}

pub fn parse_fields(params: &Value) -> Vec<ElicitationField> {
    if params["mode"].as_str() != Some("form") {
        return Vec::new();
    }
    let Some(props) = params.pointer("/requestedSchema/properties").and_then(Value::as_object) else {
        return Vec::new();
    };
    let mut keys: Vec<&String> = props.keys().filter(|key| !key.ends_with("_other")).collect();
    keys.sort_by(|a, b| natural_key(a).cmp(&natural_key(b)));
    keys.into_iter()
        .filter_map(|key| parse_field(key, &props[key], props))
        .take(MAX_QUESTIONS)
        .collect()
}

pub fn handle(state: &mut State, rpc_id: Value, params: &Value) -> ElicitationStep {
    let busy = state.turn.as_ref().is_some_and(|turn| !turn.cancelled);
    if !busy {
        return ElicitationStep::Reply(cancelled());
    }
    let fields = parse_fields(params);
    if fields.is_empty() {
        return ElicitationStep::Reply(decline());
    }
    let questions: Vec<Value> = fields
        .iter()
        .map(|field| {
            let options: Vec<Value> = field
                .choices
                .iter()
                .map(|choice| json!({ "label": choice.label, "description": "" }))
                .collect();
            json!({
                "question": field.question,
                "header": "",
                "options": options,
                "multiSelect": field.multi_select,
            })
        })
        .collect();
    let tool_id = params["toolCallId"].as_str().filter(|id| !id.is_empty()).unwrap_or("ask_question").to_string();
    let tool = ToolCard {
        id: tool_id,
        title: "AskUserQuestion".into(),
        kind: "other".into(),
        status: ToolStatus::Pending,
        input: Some(json!({ "questions": questions })),
        ..ToolCard::default()
    };
    let request_id = state.next_permission_id();
    state.permissions.insert(
        request_id.clone(),
        PendingPermission { rpc_id, kind: PendingKind::Elicitation { fields } },
    );
    let options = vec![PermissionOption { id: "reject_once".into(), name: "Skip".into(), kind: PermissionKind::RejectOnce }];
    ElicitationStep::Ask(AgentEvent::PermissionRequested { request: PermissionRequest { request_id, tool, options } })
}

fn find_const<'a>(field: &'a ElicitationField, label: &str) -> Option<&'a str> {
    field
        .choices
        .iter()
        .find(|choice| choice.label == label || choice.const_val == label)
        .map(|choice| choice.const_val.as_str())
}

fn write_from_selection(content: &mut Map<String, Value>, field: &ElicitationField, selection: &Value) -> bool {
    let Some(obj) = selection.as_object() else { return false };
    let mut picked: Vec<String> = Vec::new();
    if let Some(labels) = obj.get("labels").and_then(Value::as_array) {
        for raw in labels {
            let Some(label) = raw.as_str() else { continue };
            if let Some(code) = find_const(field, label)
                && !picked.iter().any(|existing| existing == code)
            {
                picked.push(code.to_string());
            }
        }
    }
    let other = obj.get("other").and_then(Value::as_str).map(str::trim).filter(|text| !text.is_empty());
    if field.multi_select {
        if !picked.is_empty() {
            content.insert(field.key.clone(), Value::Array(picked.into_iter().map(Value::String).collect()));
        }
    } else if let Some(first) = picked.into_iter().next() {
        content.insert(field.key.clone(), Value::String(first));
    }
    if let Some(text) = other
        && let Some(other_key) = &field.other_key
    {
        content.insert(other_key.clone(), Value::String(text.to_string()));
    }
    true
}

fn write_from_plain(content: &mut Map<String, Value>, field: &ElicitationField, raw: &str) {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return;
    }
    if !field.multi_select {
        if let Some(code) = find_const(field, trimmed) {
            content.insert(field.key.clone(), Value::String(code.to_string()));
        } else if let Some(other_key) = &field.other_key {
            content.insert(other_key.clone(), Value::String(trimmed.to_string()));
        }
        return;
    }
    let mut picked: Vec<String> = Vec::new();
    let mut custom: Vec<&str> = Vec::new();
    for part in trimmed.split(", ").map(str::trim).filter(|part| !part.is_empty()) {
        if let Some(code) = find_const(field, part) {
            if !picked.iter().any(|existing| existing == code) {
                picked.push(code.to_string());
            }
        } else {
            custom.push(part);
        }
    }
    if !picked.is_empty() {
        content.insert(field.key.clone(), Value::Array(picked.into_iter().map(Value::String).collect()));
    }
    if !custom.is_empty()
        && let Some(other_key) = &field.other_key
    {
        content.insert(other_key.clone(), Value::String(custom.join(", ")));
    }
}

pub fn answer(fields: &[ElicitationField], option_id: &str) -> Result<Value, String> {
    if option_id == "reject_once" {
        return Ok(decline());
    }
    if option_id.len() > MAX_ANSWER_BYTES {
        return Err("Answer is too large".into());
    }
    let parsed: Value = serde_json::from_str(option_id).map_err(|_| "Invalid question answer payload".to_string())?;
    let selections = parsed.get("selections").and_then(Value::as_object);
    let answers = parsed.get("answers").and_then(Value::as_object);
    if selections.is_none() && answers.is_none() {
        return Err("Missing question answers".into());
    }
    let mut content = Map::new();
    for field in fields {
        if let Some(selection) = selections.and_then(|map| map.get(&field.question))
            && write_from_selection(&mut content, field, selection)
        {
            continue;
        }
        if let Some(plain) = answers.and_then(|map| map.get(&field.question)).and_then(Value::as_str) {
            write_from_plain(&mut content, field, plain);
        }
    }
    if content.is_empty() {
        return Ok(decline());
    }
    Ok(json!({ "action": "accept", "content": content }))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_params() -> Value {
        json!({
            "sessionId": "s1",
            "toolCallId": "call_1",
            "mode": "form",
            "message": "The agent has 2 questions.",
            "requestedSchema": {
                "type": "object",
                "properties": {
                    "q10": {
                        "type": "string",
                        "title": "Pick style:",
                        "oneOf": [
                            { "const": "1", "title": "Short, crisp" },
                            { "const": "2", "title": "Detailed" }
                        ]
                    },
                    "q10_other": { "type": "string", "title": "Other" },
                    "q2": {
                        "type": "array",
                        "title": "Choose colors:",
                        "items": {
                            "anyOf": [
                                { "const": "1", "title": "Red, warm" },
                                { "const": "2", "title": "Blue" }
                            ]
                        }
                    },
                    "q2_other": { "type": "string", "title": "Other" }
                }
            }
        })
    }

    #[test]
    fn parses_fields_in_natural_numeric_order() {
        let fields = parse_fields(&sample_params());
        assert_eq!(fields.len(), 2);
        assert_eq!(fields[0].key, "q2");
        assert!(fields[0].multi_select);
        assert_eq!(fields[0].other_key.as_deref(), Some("q2_other"));
        assert_eq!(fields[1].key, "q10");
        assert!(!fields[1].multi_select);
    }

    #[test]
    fn encodes_structured_selections_including_commas_and_other() {
        let fields = parse_fields(&sample_params());
        let payload = json!({
            "answers": {
                "Choose colors:": "Red, warm, Custom shade",
                "Pick style:": "Short, crisp"
            },
            "selections": {
                "Choose colors:": { "labels": ["Red, warm"], "other": "Custom shade" },
                "Pick style:": { "labels": ["Short, crisp"] }
            }
        })
        .to_string();

        let reply = answer(&fields, &payload).expect("valid answer");
        assert_eq!(
            reply,
            json!({
                "action": "accept",
                "content": {
                    "q2": ["1"],
                    "q2_other": "Custom shade",
                    "q10": "1"
                }
            })
        );
    }

    #[test]
    fn supports_plain_other_answer_and_decline_on_skip() {
        let fields = parse_fields(&sample_params());
        let plain = json!({
            "answers": {
                "Pick style:": "Something completely custom"
            }
        })
        .to_string();
        assert_eq!(
            answer(&fields, &plain).expect("other answer"),
            json!({
                "action": "accept",
                "content": { "q10_other": "Something completely custom" }
            })
        );
        assert_eq!(answer(&fields, "reject_once").expect("skip"), json!({ "action": "decline" }));
    }

    #[test]
    fn declines_unsupported_non_form_or_empty_schemas() {
        assert!(parse_fields(&json!({ "mode": "url" })).is_empty());
        assert!(parse_fields(&json!({ "mode": "form", "requestedSchema": { "type": "object", "properties": { "name": { "type": "string" } } } })).is_empty());
    }
}
