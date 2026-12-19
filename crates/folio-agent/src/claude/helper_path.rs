use crate::detect::{current_search_dirs, find_in, is_executable};
use std::path::{Path, PathBuf};

const HELPER_FILE: &str = "folio-claude.mjs";

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct HelperLaunch {
    pub program: PathBuf,
    pub args: Vec<String>,
}

pub fn helper_candidates(exe_dir: Option<&Path>, dev_root: Option<&Path>) -> Vec<PathBuf> {
    let mut list = Vec::new();
    if let Some(path) = std::env::var_os("FOLIO_CLAUDE_HELPER").or_else(|| std::env::var_os("CAIRN_CLAUDE_HELPER")) {
        list.push(PathBuf::from(path));
    }
    if let Some(dir) = exe_dir {
        list.push(dir.join("../Resources/agents/claude").join(HELPER_FILE));
        list.push(dir.join("agents/claude").join(HELPER_FILE));
    }
    if let Some(root) = dev_root {
        list.push(root.join("agent-helpers/claude/dist").join(HELPER_FILE));
        list.push(root.join("agent-helpers/claude/src/main.ts"));
    }
    list
}

pub fn runtime_candidates(exe_dir: Option<&Path>) -> Vec<PathBuf> {
    let bun = format!("bun{}", std::env::consts::EXE_SUFFIX);
    let mut list = Vec::new();
    if let Some(path) = std::env::var_os("FOLIO_JS_RUNTIME").or_else(|| std::env::var_os("CAIRN_JS_RUNTIME")) {
        list.push(PathBuf::from(path));
    }
    if let Some(dir) = exe_dir {
        list.push(dir.join("../Resources/runtime").join(&bun));
        list.push(dir.join("runtime").join(&bun));
    }
    list.extend(find_in(&current_search_dirs(), "bun"));
    list
}

fn missing_helper_message() -> &'static str {
    if cfg!(debug_assertions) {
        MISSING_HELPER_DEV
    } else {
        MISSING_HELPER_RELEASE
    }
}

pub fn helper_launch() -> Result<HelperLaunch, String> {
    let exe_dir = std::env::current_exe().ok().and_then(|exe| exe.parent().map(Path::to_path_buf));
    let dev_root = cfg!(debug_assertions).then(|| Path::new(env!("CARGO_MANIFEST_DIR")).join("../.."));
    let helper = helper_candidates(exe_dir.as_deref(), dev_root.as_deref()).into_iter().find(|path| path.is_file());
    let helper = helper.ok_or_else(missing_helper_message)?;
    let runtime = runtime_candidates(exe_dir.as_deref()).into_iter().find(|path| is_executable(path));
    let runtime = match runtime {
        Some(bun) => bun,
        None if helper.extension().is_some_and(|ext| ext == "mjs") => find_in(&current_search_dirs(), "node").ok_or(NO_RUNTIME)?,
        None => return Err(NO_RUNTIME.into()),
    };
    let helper = helper.canonicalize().unwrap_or(helper);
    Ok(HelperLaunch { program: runtime, args: vec![helper.to_string_lossy().into_owned()] })
}

const MISSING_HELPER_DEV: &str = "Folio Note's Claude helper is missing. Build it with: cd agent-helpers/claude && bun install && bun run build";
const MISSING_HELPER_RELEASE: &str = "Folio Note's Claude helper is missing from this installation. Reinstall Folio Note, then try again.";
const NO_RUNTIME: &str = "Folio Note needs Bun or Node to run Claude Code. Install Bun from https://bun.sh, then try again.";
