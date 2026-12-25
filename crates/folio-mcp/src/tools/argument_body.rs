use super::argument_names::{BODY_NAMES, only_real_name};
use serde_json::{Map, Value};
use std::borrow::Cow;

fn holds_text(value: &Value) -> bool {
    !value.is_null() && value != ""
}

fn refusal(tool: &str, names: &[&str], real: &str) -> String {
    let quoted: Vec<String> = names.iter().map(|name| format!("\"{name}\"")).collect();
    format!("{tool} got different body text as {}. Nothing was saved. Send the text once, as \"{real}\".", quoted.join(" and "))
}

pub fn with_one_body<'a>(tool: &str, arguments: &'a Value, properties: &Map<String, Value>) -> Result<Cow<'a, Value>, String> {
    let unchanged = Ok(Cow::Borrowed(arguments));
    let (Some(sent), Some((real, _))) = (arguments.as_object(), only_real_name(&BODY_NAMES, properties)) else {
        return unchanged;
    };
    let others: Vec<&str> = BODY_NAMES.others.iter().copied().filter(|name| !properties.contains_key(*name) && sent.get(*name).is_some_and(holds_text)).collect();
    let Some(text) = others.first().map(|name| &sent[*name]) else {
        return unchanged;
    };
    let mut names = others.clone();
    if sent.get(real).is_some_and(|value| !value.is_null()) {
        names.push(real);
    }
    if names.iter().any(|name| sent[*name] != *text) {
        return Err(refusal(tool, &names, real));
    }
    let mut settled = sent.clone();
    settled.retain(|name, _| !others.contains(&name.as_str()));
    settled.insert(real.to_string(), text.clone());
    Ok(Cow::Owned(Value::Object(settled)))
}
