use folio_agent_protocol::{AgentOption, OptionCategory, OptionValue};
use serde_json::Value;

pub const LEGACY_MODEL: &str = "model";
pub const LEGACY_MODE: &str = "mode";

#[derive(Clone, Debug, Default, PartialEq)]
pub struct ParsedOptions {
    pub options: Vec<AgentOption>,
    pub legacy: bool,
}

pub fn parse(result: &Value) -> ParsedOptions {
    if let Some(configs) = result["configOptions"].as_array() {
        let options = configs.iter().filter(|config| config["type"] == "select").filter_map(config_option).collect();
        return ParsedOptions { options, legacy: false };
    }
    let mut options = Vec::new();
    if let Some(models) = result.pointer("/models/availableModels").and_then(Value::as_array) {
        let current = result.pointer("/models/currentModelId").and_then(Value::as_str).unwrap_or("");
        let values = models.iter().filter_map(|model| value_of(model, "modelId")).collect();
        options.push(legacy_option(LEGACY_MODEL, "Model", OptionCategory::Model, current, values));
    }
    if let Some(modes) = result.pointer("/modes/availableModes").and_then(Value::as_array) {
        let current = result.pointer("/modes/currentModeId").and_then(Value::as_str).unwrap_or("");
        let values = modes.iter().filter_map(|mode| value_of(mode, "id")).collect();
        options.push(legacy_option(LEGACY_MODE, "Mode", OptionCategory::Mode, current, values));
    }
    ParsedOptions { options, legacy: true }
}

fn config_option(config: &Value) -> Option<AgentOption> {
    let id = config["id"].as_str()?.to_string();
    let name = config["name"].as_str().unwrap_or(&id).to_string();
    let category = config["category"].as_str().or(config["id"].as_str()).unwrap_or("");
    let category = serde_json::from_value(Value::from(category)).unwrap_or_default();
    let values = flat_values(config).iter().filter_map(|value| value_of(value, "value")).collect();
    Some(AgentOption {
        id,
        name,
        description: config["description"].as_str().unwrap_or("").to_string(),
        category,
        current: config["currentValue"].as_str().unwrap_or("").to_string(),
        values,
    })
}

fn flat_values(config: &Value) -> Vec<Value> {
    let listed = config["options"].as_array().cloned().unwrap_or_default();
    listed.into_iter().flat_map(|entry| entry["options"].as_array().cloned().unwrap_or_else(|| vec![entry])).collect()
}

fn value_of(entry: &Value, id_key: &str) -> Option<OptionValue> {
    let id = entry[id_key].as_str()?.to_string();
    Some(OptionValue {
        name: entry["name"].as_str().filter(|name| !name.is_empty()).unwrap_or(&id).to_string(),
        description: entry["description"].as_str().unwrap_or("").to_string(),
        id,
    })
}

fn legacy_option(id: &str, name: &str, category: OptionCategory, current: &str, values: Vec<OptionValue>) -> AgentOption {
    AgentOption { id: id.into(), name: name.into(), description: String::new(), category, current: current.into(), values }
}

pub fn set_request(legacy: bool, session_id: &str, option_id: &str, value: &str) -> (&'static str, Value) {
    match (legacy, option_id) {
        (true, LEGACY_MODEL) => ("session/set_model", serde_json::json!({ "sessionId": session_id, "modelId": value })),
        (true, _) => ("session/set_mode", serde_json::json!({ "sessionId": session_id, "modeId": value })),
        (false, _) => (
            "session/set_config_option",
            serde_json::json!({ "sessionId": session_id, "configId": option_id, "value": value }),
        ),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn legacy_models_and_modes_become_options() {
        let result = json!({
            "models": { "currentModelId": "m2", "availableModels": [{ "modelId": "m1", "name": "One" }, { "modelId": "m2", "name": "" }] },
            "modes": { "currentModeId": "ask", "availableModes": [{ "id": "ask", "name": "Ask" }] },
        });
        let parsed = parse(&result);
        assert!(parsed.legacy);
        assert_eq!(parsed.options[0].current, "m2");
        assert_eq!(parsed.options[0].values[1].name, "m2");
        assert_eq!(parsed.options[1].category, OptionCategory::Mode);
        assert_eq!(set_request(true, "s", LEGACY_MODEL, "m1").0, "session/set_model");
        assert_eq!(set_request(true, "s", LEGACY_MODE, "ask").0, "session/set_mode");
        assert_eq!(set_request(false, "s", "model", "x").0, "session/set_config_option");
    }

    #[test]
    fn config_categories_fall_back_to_the_id() {
        let result = json!({ "configOptions": [
            { "id": "thought_level", "type": "select", "currentValue": "low", "options": [{ "value": "low" }] },
            { "id": "speed", "type": "select", "currentValue": "x", "options": [] },
            { "id": "flag", "type": "boolean" },
        ]});
        let parsed = parse(&result);
        assert_eq!(parsed.options.len(), 2);
        assert_eq!(parsed.options[0].category, OptionCategory::ThoughtLevel);
        assert_eq!(parsed.options[1].category, OptionCategory::Other);
    }
}
