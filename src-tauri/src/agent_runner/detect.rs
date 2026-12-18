use serde::Serialize;
use std::path::{Path, PathBuf};

pub const AGENT_COMMANDS: [&str; 4] = ["claude", "gemini", "codex", "cursor-agent"];
const EXTRA_DIRS: [&str; 6] = [".local/bin", ".bun/bin", ".npm-global/bin", ".cargo/bin", "/opt/homebrew/bin", "/usr/local/bin"];

#[derive(Debug, Serialize, PartialEq)]
pub struct FoundAgent {
    pub name: String,
    pub path: String,
    pub found: bool,
}

pub fn search_dirs(path_env: Option<&str>, home: Option<&Path>) -> Vec<PathBuf> {
    let mut dirs: Vec<PathBuf> = path_env.map(|value| std::env::split_paths(value).collect()).unwrap_or_default();
    for extra in EXTRA_DIRS {
        let dir = match (extra.starts_with('/'), home) {
            (true, _) => PathBuf::from(extra),
            (false, Some(home)) => home.join(extra),
            (false, None) => continue,
        };
        if !dirs.contains(&dir) {
            dirs.push(dir);
        }
    }
    dirs
}

pub fn find_in(dirs: &[PathBuf], name: &str) -> Option<PathBuf> {
    dirs.iter().map(|dir| dir.join(name)).find(|candidate| is_executable(candidate))
}

fn is_executable(path: &Path) -> bool {
    let Ok(metadata) = std::fs::metadata(path) else {
        return false;
    };
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        metadata.is_file() && metadata.permissions().mode() & 0o111 != 0
    }
    #[cfg(not(unix))]
    {
        metadata.is_file()
    }
}

pub fn current_search_dirs() -> Vec<PathBuf> {
    let path_env = std::env::var("PATH").ok();
    let home = std::env::var_os("HOME").map(PathBuf::from);
    search_dirs(path_env.as_deref(), home.as_deref())
}

pub fn child_path_env() -> String {
    std::env::join_paths(current_search_dirs()).map(|value| value.to_string_lossy().into_owned()).unwrap_or_default()
}

#[tauri::command]
pub fn detect_agents() -> Vec<FoundAgent> {
    let dirs = current_search_dirs();
    AGENT_COMMANDS
        .iter()
        .map(|name| {
            let path = find_in(&dirs, name);
            FoundAgent {
                name: name.to_string(),
                found: path.is_some(),
                path: path.map(|path| path.to_string_lossy().into_owned()).unwrap_or_default(),
            }
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn common_dirs_are_added_after_path_once() {
        let dirs = search_dirs(Some("/usr/bin:/opt/homebrew/bin"), Some(Path::new("/Users/me")));
        assert_eq!(dirs[0], PathBuf::from("/usr/bin"));
        assert!(dirs.contains(&PathBuf::from("/Users/me/.local/bin")));
        assert_eq!(dirs.iter().filter(|dir| **dir == PathBuf::from("/opt/homebrew/bin")).count(), 1);
    }

    #[test]
    fn home_dirs_are_skipped_without_home() {
        let dirs = search_dirs(None, None);
        assert!(dirs.iter().all(|dir| dir.is_absolute()));
    }

    #[cfg(unix)]
    #[test]
    fn finds_only_executable_files() {
        use std::os::unix::fs::PermissionsExt;
        let dir = std::env::temp_dir().join(format!("cairn-detect-test-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(dir.join("claude"), "#!/bin/sh\n").unwrap();
        std::fs::write(dir.join("gemini"), "plain").unwrap();
        std::fs::set_permissions(dir.join("claude"), std::fs::Permissions::from_mode(0o755)).unwrap();
        let dirs = vec![dir.clone()];
        let found = find_in(&dirs, "claude");
        let missing = find_in(&dirs, "gemini");
        std::fs::remove_dir_all(&dir).unwrap();
        assert_eq!(found, Some(dir.join("claude")));
        assert_eq!(missing, None);
    }
}
