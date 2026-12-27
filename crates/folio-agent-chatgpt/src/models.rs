use folio_agent_openrouter::DEFAULT_LEVEL;
use serde::Serialize;
use serde_json::Value;

const MAX_MODELS: usize = 100;
const MAX_NAME_CHARS: usize = 100;
const MAX_LEVELS: usize = 12;
/// Offered when OpenAI's list does not say which levels a model has.
const USUAL_LEVELS: [&str; 3] = ["low", "medium", "high"];

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct Model {
    pub id: String,
    pub name: String,
    /// How hard it can be told to think, in OpenAI's words and order.
    #[serde(skip)]
    pub thinking: Vec<String>,
}

impl Model {
    /// A model of which only the id is known.
    pub fn named(id: &str) -> Self {
        Self { id: id.into(), name: id.into(), thinking: usual_levels() }
    }
}

fn usual_levels() -> Vec<String> {
    USUAL_LEVELS.map(String::from).to_vec()
}

fn is_level(level: &str) -> bool {
    !level.is_empty() && level.len() <= 20 && level != DEFAULT_LEVEL && level.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit())
}

fn levels_of(entry: &Value) -> Vec<String> {
    let Some(offered) = entry["supported_reasoning_levels"].as_array() else { return usual_levels() };
    let mut levels: Vec<String> = Vec::new();
    for level in offered.iter().filter_map(|item| item["effort"].as_str()).filter(|level| is_level(level)) {
        if levels.len() < MAX_LEVELS && !levels.iter().any(|known| known == level) {
            levels.push(level.to_string());
        }
    }
    levels
}

pub fn is_model_id(id: &str) -> bool {
    !id.is_empty() && id.len() <= 200 && id.chars().all(|c| c.is_ascii_graphic())
}

/// The models OpenAI wants shown, in OpenAI's order. None when it is not a list.
pub fn parse_models(text: &str) -> Option<Vec<Model>> {
    let body: Value = serde_json::from_str(text).ok()?;
    let shown = body["models"].as_array()?.iter().filter(|entry| entry["visibility"] == "list");
    let model = |entry: &Value| {
        let id = entry["slug"].as_str().filter(|id| is_model_id(id))?;
        let name: String = entry["display_name"].as_str().unwrap_or(id).chars().filter(|c| !c.is_control()).take(MAX_NAME_CHARS).collect();
        Some(Model { id: id.to_string(), name, thinking: levels_of(entry) })
    };
    Some(shown.filter_map(model).take(MAX_MODELS).collect())
}
