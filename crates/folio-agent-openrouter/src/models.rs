use serde::Serialize;
use serde_json::Value;

const PREFERRED_PREFIXES: [&str; 4] = ["anthropic/claude-sonnet", "anthropic/claude", "openai/gpt-5", "google/gemini"];

#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct ModelInfo {
    pub id: String,
    pub name: String,
    pub context_length: Option<u64>,
    pub images: bool,
    pub prompt_per_million: Option<f64>,
    pub completion_per_million: Option<f64>,
}

fn per_million(price: &Value) -> Option<f64> {
    let per_token: f64 = price.as_str()?.parse().ok()?;
    Some((per_token * 1_000_000.0 * 1000.0).round() / 1000.0)
}

fn can_call_tools(entry: &Value) -> bool {
    entry["supported_parameters"].as_array().is_some_and(|list| list.iter().any(|item| item == "tools"))
}

fn model_of(entry: &Value) -> Option<ModelInfo> {
    let id = entry["id"].as_str()?.to_string();
    let inputs = entry["architecture"]["input_modalities"].as_array();
    Some(ModelInfo {
        name: entry["name"].as_str().unwrap_or(&id).to_string(),
        context_length: entry["context_length"].as_u64(),
        images: inputs.is_some_and(|list| list.iter().any(|item| item == "image")),
        prompt_per_million: per_million(&entry["pricing"]["prompt"]),
        completion_per_million: per_million(&entry["pricing"]["completion"]),
        id,
    })
}

pub fn parse_models(text: &str) -> Result<Vec<ModelInfo>, String> {
    let body: Value = serde_json::from_str(text).map_err(|_| "OpenRouter sent a model list Folio Note cannot read".to_string())?;
    let list = body["data"].as_array().ok_or("OpenRouter sent a model list Folio Note cannot read")?;
    Ok(list.iter().filter(|entry| can_call_tools(entry)).filter_map(model_of).collect())
}

pub fn default_model(models: &[ModelInfo]) -> Option<String> {
    let preferred = PREFERRED_PREFIXES.iter().find_map(|prefix| models.iter().find(|model| model.id.starts_with(prefix)));
    preferred.or(models.first()).map(|model| model.id.clone())
}
