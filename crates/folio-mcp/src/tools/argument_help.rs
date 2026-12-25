use super::argument_body::with_one_body;
use super::argument_names::{is_given, with_real_names};
use super::{Context, definitions};
use serde_json::{Map, Value};
use std::borrow::Cow;

const MAX_LISTED_UNKNOWN: usize = 5;
const MAX_NAME_CHARS: usize = 40;

pub struct Checked<'a> {
    tool: &'a str,
    properties: &'static Map<String, Value>,
    required: Vec<&'static str>,
    pub arguments: Cow<'a, Value>,
}

pub fn check<'a>(tool: &'a str, arguments: &'a Value) -> Result<Checked<'a>, String> {
    let unknown = || format!("unknown tool: {tool}");
    let schema = &definitions().iter().find(|known| known["name"] == tool).ok_or_else(unknown)?["inputSchema"];
    let properties = schema["properties"].as_object().ok_or_else(unknown)?;
    let required = schema["required"].as_array().ok_or_else(unknown)?.iter().filter_map(Value::as_str).collect();
    let arguments = match with_one_body(tool, arguments, properties)? {
        Cow::Borrowed(sent) => with_real_names(sent, properties),
        Cow::Owned(settled) => Cow::Owned(with_real_names(&settled, properties).into_owned()),
    };
    Ok(Checked { tool, properties, required, arguments })
}

fn is_hidden_character(character: char) -> bool {
    character.is_control() || matches!(character, '\u{200b}'..='\u{200f}' | '\u{2028}'..='\u{202e}' | '\u{2066}'..='\u{2069}' | '\u{feff}')
}

fn readable(text: &str) -> String {
    text.chars().filter(|character| !is_hidden_character(*character)).take(MAX_NAME_CHARS).collect()
}

impl Checked<'_> {
    fn takes(&self) -> String {
        let required = self.required.iter().map(|name| format!("{name} (required)"));
        let mut optional: Vec<String> = self.properties.keys().filter(|name| !self.required.contains(&name.as_str())).cloned().collect();
        optional.sort();
        let names: Vec<String> = required.chain(optional).collect();
        if names.is_empty() { "nothing".to_string() } else { names.join(", ") }
    }

    pub fn note(&self) -> Option<String> {
        let sent = self.arguments.as_object()?;
        let unknown: Vec<&String> = sent.keys().filter(|key| !self.properties.contains_key(*key)).collect();
        if unknown.is_empty() {
            return None;
        }
        let listed: Vec<String> = unknown.iter().take(MAX_LISTED_UNKNOWN).map(|name| format!("\"{}\"", readable(name))).collect();
        let more = match unknown.len().saturating_sub(MAX_LISTED_UNKNOWN) {
            0 => String::new(),
            count => format!(" and {count} more"),
        };
        let ignored = if unknown.len() == 1 { "it was" } else { "they were" };
        Some(format!("Note: {} does not know {}{more}, so {ignored} ignored. It takes: {}.", self.tool, listed.join(", "), self.takes()))
    }

    fn is_missing(&self, name: &str) -> bool {
        self.arguments.as_object().is_none_or(|sent| !is_given(sent, name, &self.properties[name]))
    }

    pub fn explain(&self, context: &Context, message: String) -> String {
        if !message.contains("is required") && !self.required.iter().any(|name| self.is_missing(name)) {
            return message;
        }
        let spaces = if self.required.contains(&"space_id") && self.is_missing("space_id") { space_lines(context) } else { String::new() };
        format!("{message}\n{} takes: {}.{spaces}", self.tool, self.takes())
    }
}

fn space_lines(context: &Context) -> String {
    let Ok(spaces) = context.store.list_spaces() else {
        return String::new();
    };
    let lines: Vec<String> = spaces.iter().map(|space| format!("\n{} {}", space.id, readable(&space.name))).collect();
    format!("\nSpaces:{}", lines.concat())
}
