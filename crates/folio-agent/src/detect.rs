use std::path::{Path, PathBuf};

const EXTRA_DIRS: [&str; 7] = [".local/bin", ".bun/bin", ".npm-global/bin", ".cargo/bin", ".volta/bin", "/opt/homebrew/bin", "/usr/local/bin"];

pub fn search_dirs(path_env: Option<&str>, home: Option<&Path>) -> Vec<PathBuf> {
    let mut dirs: Vec<PathBuf> = path_env.map(|value| std::env::split_paths(value).collect()).unwrap_or_default();
    let mut add = |dir: PathBuf| {
        if !dirs.contains(&dir) {
            dirs.push(dir);
        }
    };
    for extra in EXTRA_DIRS {
        match (extra.starts_with('/'), home) {
            (true, _) => add(PathBuf::from(extra)),
            (false, Some(home)) => add(home.join(extra)),
            (false, None) => {}
        }
    }
    if let Some(home) = home {
        for dir in nvm_dirs(home) {
            add(dir);
        }
    }
    dirs
}

fn nvm_dirs(home: &Path) -> Vec<PathBuf> {
    let Ok(entries) = std::fs::read_dir(home.join(".nvm/versions/node")) else { return Vec::new() };
    let mut dirs: Vec<PathBuf> = entries.flatten().map(|entry| entry.path().join("bin")).filter(|dir| dir.is_dir()).collect();
    dirs.sort();
    dirs.reverse();
    dirs
}

pub fn find_in(dirs: &[PathBuf], name: &str) -> Option<PathBuf> {
    let file = format!("{name}{}", std::env::consts::EXE_SUFFIX);
    dirs.iter().map(|dir| dir.join(&file)).find(|candidate| is_executable(candidate))
}

pub fn is_executable(path: &Path) -> bool {
    let Ok(metadata) = std::fs::metadata(path) else { return false };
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

pub fn home_dir() -> Option<PathBuf> {
    std::env::var_os("HOME").or_else(|| std::env::var_os("USERPROFILE")).map(PathBuf::from)
}

pub fn current_search_dirs() -> Vec<PathBuf> {
    let path_env = std::env::var("PATH").ok();
    search_dirs(path_env.as_deref(), home_dir().as_deref())
}

pub fn child_path_env() -> String {
    std::env::join_paths(current_search_dirs()).map(|value| value.to_string_lossy().into_owned()).unwrap_or_default()
}

pub fn find_program(name: &str) -> Option<PathBuf> {
    if name == "claude" {
        let native = home_dir().map(|home| home.join(".local/bin").join(format!("claude{}", std::env::consts::EXE_SUFFIX)));
        if let Some(native) = native.filter(|path| is_executable(path)) {
            return Some(native);
        }
    }
    find_in(&current_search_dirs(), name)
}
