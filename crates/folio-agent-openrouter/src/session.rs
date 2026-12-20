use crate::models::ModelInfo;
use folio_agent_protocol::{ACCESS_MODES, AccessMode, AgentOption, OptionCategory, OptionValue, PromptSupport, SessionInfo};

pub const AGENT_ID: &str = "openrouter";
pub const FALLBACK_MODEL: &str = "anthropic/claude-sonnet-4.5";
const MENU_SIZE: usize = 40;

pub fn model_option(models: &[ModelInfo], current: &str) -> AgentOption {
    let mut values: Vec<OptionValue> = models
        .iter()
        .take(MENU_SIZE)
        .map(|model| OptionValue { id: model.id.clone(), name: model.name.clone(), description: model.id.clone() })
        .collect();
    if !values.iter().any(|value| value.id == current) {
        values.insert(0, OptionValue { id: current.to_string(), name: current.to_string(), description: String::new() });
    }
    AgentOption {
        id: "model".into(),
        name: "Model".into(),
        description: "OpenRouter models that can use tools".into(),
        category: OptionCategory::Model,
        current: current.to_string(),
        values,
    }
}

pub fn session_info(session_id: &str, models: &[ModelInfo], model: &str, mode: AccessMode) -> SessionInfo {
    SessionInfo {
        agent: AGENT_ID.into(),
        session_id: Some(session_id.to_string()),
        options: vec![model_option(models, model)],
        prompt_support: PromptSupport { images: true, pdfs: true },
        access_mode: mode,
        access_modes: ACCESS_MODES.to_vec(),
        ..SessionInfo::default()
    }
}
