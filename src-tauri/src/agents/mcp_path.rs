use std::path::{Path, PathBuf};

const BINARY: &str = if cfg!(windows) { "folio-mcp.exe" } else { "folio-mcp" };

pub fn candidates(app_exe: Option<&Path>, workspace: &Path, dev_build: bool) -> Vec<PathBuf> {
    let mut list = Vec::new();
    if let Some(dir) = app_exe.and_then(Path::parent) {
        list.push(dir.join(BINARY));
    }
    if dev_build {
        list.push(workspace.join("target/release").join(BINARY));
        list.push(workspace.join("target/debug").join(BINARY));
    }
    list
}

pub fn resolve() -> Result<PathBuf, String> {
    let exe = std::env::current_exe().ok();
    let workspace = Path::new(env!("CARGO_MANIFEST_DIR")).join("..");
    candidates(exe.as_deref(), &workspace, cfg!(debug_assertions))
        .into_iter()
        .find(|path| path.is_file())
        .map(|path| path.canonicalize().unwrap_or(path))
        .ok_or_else(|| "Folio Note's MCP server is missing. Build it with: cargo build -p folio-mcp --release".to_string())
}

#[tauri::command]
pub fn folio_mcp_path() -> Result<String, String> {
    resolve().map(|path| path.to_string_lossy().into_owned())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn bundled_binary_next_to_the_app_comes_first() {
        let list = candidates(Some(Path::new("/App/Contents/MacOS/folio-note")), Path::new("/ws"), true);
        assert_eq!(list[0], PathBuf::from("/App/Contents/MacOS").join(BINARY));
        assert_eq!(list[1], PathBuf::from("/ws/target/release").join(BINARY));
        assert_eq!(list[2], PathBuf::from("/ws/target/debug").join(BINARY));
    }

    #[test]
    fn release_builds_never_look_in_the_workspace() {
        let list = candidates(Some(Path::new("/App/folio-note")), Path::new("/ws"), false);
        assert_eq!(list.len(), 1);
    }
}
