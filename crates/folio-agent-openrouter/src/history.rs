use crate::session::AGENT_ID;
use crate::tool_pictures::{PICTURE_GONE, size_of};
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::collections::hash_map::RandomState;
use std::hash::{BuildHasher, Hasher};
use std::path::{Path, PathBuf};

/// OpenRouter's own: every service has its file and its ids.
pub const SESSION_PREFIX: &str = "or";

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
pub struct History {
    pub session_id: String,
    pub messages: Vec<Value>,
}

pub fn history_file(work_dir: &Path, agent_id: &str) -> PathBuf {
    work_dir.join(format!("{agent_id}-history.json"))
}

const TURN_FIELD: &str = "folio_turn";

fn random_hex() -> String {
    let mut hasher = RandomState::new().build_hasher();
    hasher.write_u128(std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|time| time.as_nanos()).unwrap_or(0));
    format!("{:016x}", hasher.finish())
}

pub fn new_session_id(prefix: &str) -> String {
    format!("{prefix}-{}", random_hex())
}

pub fn new_turn_id() -> String {
    format!("t-{}", random_hex())
}

pub fn tag_turn(message: &mut Value, turn_id: &str) {
    message[TURN_FIELD] = Value::String(turn_id.to_string());
}

pub fn without_turn_tag(message: &Value) -> Value {
    let mut copy = message.clone();
    if let Some(fields) = copy.as_object_mut() {
        fields.remove(TURN_FIELD);
    }
    copy
}

fn without_binary(message: &Value) -> Value {
    let Some(parts) = message["content"].as_array() else {
        return message.clone();
    };
    let kept: Vec<Value> = parts
        .iter()
        .map(|part| match part["type"].as_str() {
            Some("image_url") => json!({ "type": "text", "text": PICTURE_GONE }),
            Some("file") => json!({ "type": "text", "text": format!("[A file was attached here: {}]", part["file"]["filename"].as_str().unwrap_or("file")) }),
            _ => part.clone(),
        })
        .collect();
    let mut copy = message.clone();
    copy["content"] = Value::Array(kept);
    copy
}

impl History {
    pub fn load_or_new(work_dir: &Path, resume: Option<&str>) -> Self {
        Self::load(&history_file(work_dir, AGENT_ID), SESSION_PREFIX, resume)
    }

    pub fn load(file: &Path, prefix: &str, resume: Option<&str>) -> Self {
        let text = std::fs::read_to_string(file).unwrap_or_default();
        let saved: Option<History> = serde_json::from_str(&text).ok();
        match (saved, resume) {
            (Some(saved), Some(wanted)) if saved.session_id == wanted => saved,
            _ => History { session_id: new_session_id(prefix), messages: Vec::new() },
        }
    }

    pub fn save(&self, work_dir: &Path) -> Result<(), String> {
        self.save_to(&history_file(work_dir, AGENT_ID))
    }

    pub fn save_to(&self, file: &Path) -> Result<(), String> {
        let stored = History { session_id: self.session_id.clone(), messages: self.messages.iter().map(without_binary).collect() };
        let text = serde_json::to_string(&stored).map_err(|error| error.to_string())?;
        let partial = file.with_extension("json.partial");
        std::fs::write(&partial, text).map_err(|error| error.to_string())?;
        std::fs::rename(&partial, file).map_err(|error| error.to_string())
    }

    pub fn close_open_tool_calls(&mut self) {
        let Some(last_assistant) = self.messages.iter().rposition(|message| message["role"] == "assistant") else { return };
        let asked: Vec<String> = self.messages[last_assistant]["tool_calls"]
            .as_array()
            .into_iter()
            .flatten()
            .filter_map(|call| call["id"].as_str().map(str::to_string))
            .collect();
        for id in asked {
            let answered = self.messages[last_assistant..].iter().any(|message| message["tool_call_id"] == id.as_str());
            if !answered {
                self.messages.push(json!({ "role": "tool", "tool_call_id": id, "content": "The user stopped this before it ran." }));
            }
        }
    }

    pub fn rewind_to(&mut self, turn_id: &str) -> Result<(), String> {
        let start = self
            .messages
            .iter()
            .position(|message| message["role"] == "user" && message[TURN_FIELD] == turn_id)
            .ok_or("Could not rewind: that turn is no longer in this conversation")?;
        let next_user = self.messages[start + 1..].iter().position(|message| message["role"] == "user");
        if let Some(offset) = next_user {
            self.messages.truncate(start + 1 + offset);
        }
        Ok(())
    }

    pub fn trim_to(&mut self, limit: usize) {
        self.messages = self.request_messages(limit);
    }

    pub fn request_messages(&self, limit: usize) -> Vec<Value> {
        let mut start = 0;
        let mut total: usize = self.messages.iter().map(size_of).sum();
        let last_user = self.messages.iter().rposition(|message| message["role"] == "user").unwrap_or(0);
        while total > limit && start < last_user {
            total -= size_of(&self.messages[start]);
            start += 1;
            while start < last_user && self.messages[start]["role"] != "user" {
                total -= size_of(&self.messages[start]);
                start += 1;
            }
        }
        self.messages[start..].to_vec()
    }
}
