use std::path::{Path, PathBuf};

const EXTRA_DIRS: [&str; 7] = [".local/bin", ".bun/bin", ".npm-global/bin", ".cargo/bin", ".volta/bin", "/opt/homebrew/bin", "/usr/local/bin"];

pub fn search_dirs(path_env: Option<&str>, home: Option<&Path>) -> Vec<PathBuf> {
    search_dirs_for(path_env, home, None, None)
}

pub fn search_dirs_for(path_env: Option<&str>, home: Option<&Path>, local_app_data: Option<&Path>, app_data: Option<&Path>) -> Vec<PathBuf> {
    let mut dirs: Vec<PathBuf> = path_env.map(|value| std::env::split_paths(value).collect()).unwrap_or_default();
    let mut add = |dir: PathBuf| {
        if !dirs.contains(&dir) {
            dirs.push(dir);
        }
    };
    if let Some(local) = local_app_data {
        add(local.join("agy").join("bin"));
        add(local.join("Programs"));
    }
    if let Some(roaming) = app_data {
        add(roaming.join("npm"));
    }
    for extra in EXTRA_DIRS {
        match (extra.starts_with('/'), home) {
            (true, _) if !cfg!(windows) => add(PathBuf::from(extra)),
            (false, Some(home)) => add(home.join(extra)),
            _ => {}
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

fn local_app_data_dir() -> Option<PathBuf> {
    std::env::var_os("LOCALAPPDATA").map(PathBuf::from)
}

fn app_data_dir() -> Option<PathBuf> {
    std::env::var_os("APPDATA").map(PathBuf::from)
}

pub fn current_search_dirs() -> Vec<PathBuf> {
    let path_env = std::env::var("PATH").ok();
    search_dirs_for(path_env.as_deref(), home_dir().as_deref(), local_app_data_dir().as_deref(), app_data_dir().as_deref())
}

pub fn child_path_env() -> String {
    std::env::join_paths(current_search_dirs()).map(|value| value.to_string_lossy().into_owned()).unwrap_or_default()
}

pub fn find_program(name: &str) -> Option<PathBuf> {
    let exe = format!("{name}{}", std::env::consts::EXE_SUFFIX);
    if name == "claude" {
        let native = home_dir().map(|home| home.join(".local/bin").join(&exe));
        if let Some(native) = native.filter(|path| is_executable(path)) {
            return Some(native);
        }
    }
    if name == "agy" {
        if let Some(native) = local_app_data_dir().map(|dir| dir.join("agy").join("bin").join(&exe)).filter(|path| is_executable(path)) {
            return Some(native);
        }
        if let Some(native) = home_dir().map(|home| home.join(".local/bin").join(&exe)).filter(|path| is_executable(path)) {
            return Some(native);
        }
    }
    find_in(&current_search_dirs(), name)
}
