use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

#[derive(Clone, Debug, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct LinkEntry {
    pub mcp_path: PathBuf,
    pub rules_file: Option<PathBuf>,
}

pub type LinkRecord = BTreeMap<String, LinkEntry>;

pub fn load_record(file: &Path) -> LinkRecord {
    std::fs::read_to_string(file).ok().and_then(|text| serde_json::from_str(&text).ok()).unwrap_or_default()
}

pub fn save_record(file: &Path, record: &LinkRecord) -> Result<(), String> {
    let text = serde_json::to_string_pretty(record).map_err(|error| error.to_string())?;
    super::safe_write::write_atomic(file, &text)
}

pub fn rules_file_still_used(record: &LinkRecord, rules_file: &Path) -> bool {
    record.values().any(|entry| entry.rules_file.as_deref() == Some(rules_file))
}
