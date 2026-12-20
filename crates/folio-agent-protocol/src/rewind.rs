use serde::{Deserialize, Serialize};

const MAX_ID_CHARS: usize = 128;

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum Rewind {
    Fresh,
    To { session_id: String, checkpoint: String },
}

impl Rewind {
    pub fn check(&self) -> Result<(), String> {
        match self {
            Rewind::Fresh => Ok(()),
            Rewind::To { session_id, checkpoint } if is_rewind_id(session_id) && is_rewind_id(checkpoint) => Ok(()),
            Rewind::To { .. } => Err("That rewind point is not valid".into()),
        }
    }
}

pub fn is_rewind_id(id: &str) -> bool {
    !id.is_empty() && id.len() <= MAX_ID_CHARS && id.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_' | ':'))
}
