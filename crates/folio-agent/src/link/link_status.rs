use super::link_record::load_record;
use super::targets::{LINK_TARGETS, LinkTarget, SERVER_NAME, shown_command};
use crate::detect::{current_search_dirs, find_in, home_dir};
use serde::Serialize;
use std::path::PathBuf;
use std::time::Duration;

#[derive(Clone, Debug)]
pub struct LinkContext {
    pub home: PathBuf,
    pub mcp_path: PathBuf,
    pub record_file: PathBuf,
    pub search_dirs: Vec<PathBuf>,
    pub timeout: Duration,
}

impl LinkContext {
    pub fn for_this_computer(mcp_path: PathBuf, record_file: PathBuf) -> Result<LinkContext, String> {
        let home = home_dir().ok_or("Folio Note cannot find your home folder")?;
        Ok(LinkContext { home, mcp_path, record_file, search_dirs: current_search_dirs(), timeout: Duration::from_secs(30) })
    }

    pub fn child_env(&self) -> Vec<(String, String)> {
        let path = std::env::join_paths(&self.search_dirs).map(|value| value.to_string_lossy().into_owned()).unwrap_or_default();
        vec![("HOME".into(), self.home.to_string_lossy().into_owned()), ("PATH".into(), path)]
    }

    pub fn find(&self, target: &LinkTarget) -> Option<PathBuf> {
        find_in(&self.search_dirs, target.program)
    }
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct AgentLink {
    pub id: String,
    pub name: String,
    pub program: String,
    pub installed: bool,
    pub connected: bool,
    pub server_name: String,
    pub mcp_path: String,
    pub command: String,
    pub rules_file: Option<String>,
}

pub fn link_status(context: &LinkContext, target: &LinkTarget) -> AgentLink {
    let record = load_record(&context.record_file);
    AgentLink {
        id: target.id.into(),
        name: target.name.into(),
        program: target.program.into(),
        installed: context.find(target).is_some(),
        connected: record.contains_key(target.id),
        server_name: SERVER_NAME.into(),
        mcp_path: context.mcp_path.to_string_lossy().into_owned(),
        command: shown_command(target.program, &target.add_args(&context.mcp_path)),
        rules_file: target.rules_file(&context.home).map(|file| file.to_string_lossy().into_owned()),
    }
}

pub fn agent_links(context: &LinkContext) -> Vec<AgentLink> {
    LINK_TARGETS.iter().map(|target| link_status(context, target)).collect()
}
