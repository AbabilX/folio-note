use folio_agent_protocol::AccessMode;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::path::{Path, PathBuf};

const MAX_THREAD_BYTES: usize = 5 * 1024 * 1024;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct AgentThread {
    pub id: String,
    pub title: String,
    pub agent: String,
    pub model: String,
    pub session_id: String,
    pub updated_at: i64,
    pub messages: Value,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub access_mode: Option<AccessMode>,
}

#[derive(Debug, Serialize, PartialEq)]
pub struct ThreadSummary {
    pub id: String,
    pub title: String,
    pub agent: String,
    pub updated_at: i64,
}

pub fn is_thread_id(id: &str) -> bool {
    !id.is_empty() && id.len() <= 64 && id.chars().all(|c| c.is_ascii_alphanumeric() || c == '-')
}

fn thread_file(dir: &Path, id: &str) -> Result<PathBuf, String> {
    if !is_thread_id(id) {
        return Err("That thread id is not valid".into());
    }
    Ok(dir.join(format!("{id}.json")))
}

pub fn save(dir: &Path, thread: &AgentThread) -> Result<(), String> {
    let text = serde_json::to_string(thread).map_err(|error| error.to_string())?;
    if text.len() > MAX_THREAD_BYTES {
        return Err("This thread is too long to save. Start a new thread.".into());
    }
    folio_agent::private_dir(dir)?;
    let file = thread_file(dir, &thread.id)?;
    let partial = file.with_extension("json.partial");
    std::fs::write(&partial, text).map_err(|error| error.to_string())?;
    std::fs::rename(&partial, &file).map_err(|error| error.to_string())
}

pub fn load(dir: &Path, id: &str) -> Result<AgentThread, String> {
    let text = std::fs::read_to_string(thread_file(dir, id)?).map_err(|_| "That thread is gone".to_string())?;
    serde_json::from_str(&text).map_err(|error| error.to_string())
}

pub fn list(dir: &Path) -> Vec<ThreadSummary> {
    let Ok(entries) = std::fs::read_dir(dir) else {
        return Vec::new();
    };
    let mut threads: Vec<ThreadSummary> = entries
        .flatten()
        .filter(|entry| entry.path().extension().is_some_and(|ext| ext == "json"))
        .filter_map(|entry| std::fs::read_to_string(entry.path()).ok())
        .filter_map(|text| serde_json::from_str::<AgentThread>(&text).ok())
        .map(|thread| ThreadSummary { id: thread.id, title: thread.title, agent: thread.agent, updated_at: thread.updated_at })
        .collect();
    threads.sort_by(|a, b| b.updated_at.cmp(&a.updated_at));
    threads
}

pub fn delete(dir: &Path, id: &str) -> Result<(), String> {
    let file = thread_file(dir, id)?;
    if file.exists() {
        std::fs::remove_file(&file).map_err(|error| error.to_string())?;
    }
    let work = dir.join("work").join(id);
    if work.exists() {
        std::fs::remove_dir_all(work).map_err(|error| error.to_string())?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn thread(id: &str, updated_at: i64) -> AgentThread {
        AgentThread {
            id: id.into(),
            title: format!("Thread {id}"),
            agent: "claude".into(),
            model: "default".into(),
            session_id: String::new(),
            updated_at,
            messages: json!([{ "role": "user", "text": "hi" }]),
            access_mode: Some(AccessMode::Plan),
        }
    }

    fn temp_dir(name: &str) -> PathBuf {
        std::env::temp_dir().join(format!("folio-threads-{name}-{}", std::process::id()))
    }

    #[test]
    fn save_load_list_delete_round_trip() {
        let dir = temp_dir("round");
        save(&dir, &thread("a1", 10)).unwrap();
        save(&dir, &thread("b2", 20)).unwrap();
        assert_eq!(load(&dir, "a1").unwrap(), thread("a1", 10));
        let ids: Vec<String> = list(&dir).into_iter().map(|summary| summary.id).collect();
        assert_eq!(ids, ["b2", "a1"]);
        delete(&dir, "a1").unwrap();
        assert!(load(&dir, "a1").is_err());
        std::fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn ids_cannot_leave_the_folder() {
        let dir = temp_dir("ids");
        assert!(!is_thread_id("../secret"));
        assert!(!is_thread_id("a/b"));
        assert!(load(&dir, "../../etc/passwd").is_err());
        assert!(delete(&dir, "..").is_err());
        assert!(save(&dir, &thread("x.json", 1)).is_err());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn access_mode_is_kept_and_old_threads_still_load() {
        let dir = temp_dir("mode");
        save(&dir, &thread("m1", 1)).unwrap();
        assert_eq!(load(&dir, "m1").unwrap().access_mode, Some(AccessMode::Plan));
        let old = json!({ "id": "o1", "title": "t", "agent": "claude", "model": "", "session_id": "", "updated_at": 1, "messages": [] });
        std::fs::write(dir.join("o1.json"), old.to_string()).unwrap();
        assert_eq!(load(&dir, "o1").unwrap().access_mode, None);
        let bad = json!({ "id": "b1", "title": "t", "agent": "claude", "model": "", "session_id": "", "updated_at": 1, "messages": [], "access_mode": "root" });
        std::fs::write(dir.join("b1.json"), bad.to_string()).unwrap();
        assert!(load(&dir, "b1").is_err());
        std::fs::remove_dir_all(&dir).unwrap();
    }

    #[test]
    fn missing_folder_lists_nothing() {
        assert!(list(Path::new("/nonexistent/folio-threads")).is_empty());
    }
}
