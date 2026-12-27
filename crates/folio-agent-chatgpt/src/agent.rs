use crate::addresses::Addresses;
use crate::chatgpt::ChatGpt;
use crate::models::Model;
use crate::provider::ChatGptProvider;
use crate::trouble::Trouble;
use folio_agent_openrouter::{ThinkingLevels, ToolAgent, ToolAgentConfig};
use folio_agent_protocol::{AgentOption, EventSink, McpServer, OptionCategory, OptionValue, SharedAccess};
use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::Arc;
use std::sync::atomic::AtomicBool;

pub const AGENT_ID: &str = "chatgpt";

pub struct ChatGptConfig {
    pub addresses: Addresses,
    /// Where `chatgpt.json` is.
    pub data_dir: PathBuf,
    pub system_prompt: String,
    pub work_dir: PathBuf,
    pub mcp_server: McpServer,
    pub resume: Option<String>,
    pub rewind_at: Option<String>,
    pub access: SharedAccess,
}

fn model_option(models: Vec<Model>, current: String) -> AgentOption {
    AgentOption {
        id: "model".into(),
        name: "Model".into(),
        description: "The models of your ChatGPT plan".into(),
        category: OptionCategory::Model,
        current,
        values: models.into_iter().map(|model| OptionValue { id: model.id, name: model.name, description: String::new() }).collect(),
    }
}

fn offer(models: Vec<Model>, current: String) -> (AgentOption, ThinkingLevels) {
    let thinking = models.iter().map(|model| (model.id.clone(), model.thinking.clone())).collect();
    (model_option(models, current), thinking)
}

/// The saved model while the account still has it, else OpenAI's first one.
fn choose_model(account: &ChatGpt) -> Result<(AgentOption, ThinkingLevels), String> {
    let saved = account.status().model;
    match account.ask_models() {
        Ok(models) => {
            let first = models.first().ok_or("Your ChatGPT account has no models to offer right now.")?.id.clone();
            let current = if models.iter().any(|model| model.id == saved) { saved } else { first };
            Ok(offer(models, current))
        }
        Err(trouble) if saved.is_empty() || trouble == Trouble::SignedOut => Err(trouble.told().text),
        Err(_) => Ok(offer(vec![Model::named(&saved)], saved)),
    }
}

/// The shared turn loop, talking to ChatGPT.
pub fn start_chatgpt(config: ChatGptConfig, sink: EventSink) -> Result<ToolAgent, String> {
    let responses_url = format!("{}/responses", config.addresses.api);
    let account = ChatGpt::new(config.addresses, &config.data_dir);
    let (model_option, thinking) = choose_model(&account)?;
    let tool_agent = ToolAgentConfig {
        model_option,
        contexts: HashMap::new(),
        thinking,
        system_prompt: config.system_prompt,
        work_dir: config.work_dir,
        mcp_server: config.mcp_server,
        resume: config.resume,
        rewind_at: config.rewind_at,
        access: config.access,
    };
    let provider = ChatGptProvider { account, responses_url, without_summaries: AtomicBool::new(false) };
    ToolAgent::start(Arc::new(provider), tool_agent, sink)
}
