use folio_agent_protocol::{AgentOption, OptionCategory, OptionValue, SessionInfo};
use std::collections::HashMap;

pub const THINKING: &str = "thought_level";
/// Leaves the choice to the AI service.
pub const DEFAULT_LEVEL: &str = "default";

/// The thinking levels each model offers. A model that is not here offers none.
pub type ThinkingLevels = HashMap<String, Vec<String>>;

fn level_name(level: &str) -> String {
    if level == "xhigh" {
        return "Extra high".into();
    }
    let mut letters = level.chars();
    letters.next().map(|first| first.to_uppercase().chain(letters).collect()).unwrap_or_default()
}

fn thinking_option(levels: &[String], current: &str) -> AgentOption {
    let known = levels.iter().any(|level| level == current);
    let ids = std::iter::once(DEFAULT_LEVEL).chain(levels.iter().map(String::as_str));
    AgentOption {
        id: THINKING.into(),
        name: "Thinking".into(),
        description: "How long the model thinks before it answers".into(),
        category: OptionCategory::ThoughtLevel,
        current: if known { current } else { DEFAULT_LEVEL }.into(),
        values: ids.map(|id| OptionValue { id: id.into(), name: level_name(id), description: String::new() }).collect(),
    }
}

/// The level the person picked, or None when it is left to the AI service.
pub fn picked_level(session: &SessionInfo) -> Option<&str> {
    session.option(THINKING).map(|option| option.current.as_str()).filter(|level| *level != DEFAULT_LEVEL)
}

/// Offers the levels of `model`. A picked level stays when this model has it too.
pub fn offer_levels(session: &mut SessionInfo, all: &ThinkingLevels, model: &str) {
    let picked = picked_level(session).unwrap_or(DEFAULT_LEVEL).to_string();
    session.options.retain(|option| option.id != THINKING);
    if let Some(levels) = all.get(model).filter(|levels| !levels.is_empty()) {
        session.options.push(thinking_option(levels, &picked));
    }
}
