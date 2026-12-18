use serde_json::{Value, json};
use std::path::{Component, Path, PathBuf};

const READ_LIMIT: u64 = 10 * 1024 * 1024;

pub fn read(root: &Path, params: &Value) -> Result<Value, String> {
    let path = inside(root, params)?;
    let size = std::fs::metadata(&path).map_err(|error| error.to_string())?.len();
    if size > READ_LIMIT {
        return Err("That file is too large to read".into());
    }
    let text = std::fs::read_to_string(&path).map_err(|error| error.to_string())?;
    let start = params["line"].as_u64().unwrap_or(1).max(1) as usize - 1;
    let limit = params["limit"].as_u64().map(|limit| limit as usize).unwrap_or(usize::MAX);
    let lines: Vec<&str> = text.lines().skip(start).take(limit).collect();
    let content = if start == 0 && limit == usize::MAX { text.clone() } else { lines.join("\n") };
    Ok(json!({ "content": content }))
}

pub fn write(root: &Path, params: &Value) -> Result<Value, String> {
    let path = inside(root, params)?;
    let content = params["content"].as_str().ok_or("write needs content")?;
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent).map_err(|error| error.to_string())?;
    }
    std::fs::write(&path, content).map_err(|error| error.to_string())?;
    Ok(Value::Null)
}

pub fn inside(root: &Path, params: &Value) -> Result<PathBuf, String> {
    let raw = params["path"].as_str().ok_or("a path is needed")?;
    let path = Path::new(raw);
    let joined = if path.is_absolute() { path.to_path_buf() } else { root.join(path) };
    let clean = normalize(&joined);
    let root_real = root.canonicalize().map_err(|error| error.to_string())?;
    let existing = clean.ancestors().find(|ancestor| ancestor.exists()).ok_or("That path does not exist")?;
    let rest = clean.strip_prefix(existing).map_err(|error| error.to_string())?;
    let real = existing.canonicalize().map_err(|error| error.to_string())?;
    let full = if rest.as_os_str().is_empty() { real } else { real.join(rest) };
    if full.starts_with(&root_real) {
        Ok(full)
    } else {
        Err("Folio Note only lets the agent use files in its own work folder".into())
    }
}

fn normalize(path: &Path) -> PathBuf {
    let mut out = PathBuf::new();
    for part in path.components() {
        match part {
            Component::ParentDir => {
                out.pop();
            }
            Component::CurDir => {}
            other => out.push(other),
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn files_stay_inside_the_work_folder() {
        let root = std::env::temp_dir().join(format!("folio-acp-fs-{}", std::process::id()));
        std::fs::create_dir_all(&root).unwrap();
        write(&root, &serde_json::json!({ "path": "notes/a.txt", "content": "one\ntwo\nthree" })).unwrap();
        assert_eq!(read(&root, &serde_json::json!({ "path": "notes/a.txt", "line": 2, "limit": 1 })).unwrap()["content"], "two");
        assert!(read(&root, &serde_json::json!({ "path": "../../etc/passwd" })).is_err());
        assert!(write(&root, &serde_json::json!({ "path": "/etc/folio-test", "content": "x" })).is_err());
        std::fs::remove_dir_all(&root).unwrap();
    }
}
