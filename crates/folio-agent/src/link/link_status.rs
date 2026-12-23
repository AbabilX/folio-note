use super::link_record::load_record;
use super::desktop_config::desktop_config_file;
use super::desktop_link;
use super::targets::{LINK_TARGETS, LinkKind, LinkTarget, SERVER_NAME, shown_command};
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
    /// Windows %APPDATA% (where Claude Desktop keeps its settings there).
    pub app_data: Option<PathBuf>,
}

impl LinkContext {
    pub fn for_this_computer(mcp_path: PathBuf, record_file: PathBuf) -> Result<LinkContext, String> {
        let home = home_dir().ok_or("Folio Note cannot find your home folder")?;
        Ok(LinkContext { home, mcp_path, record_file, search_dirs: current_search_dirs(), timeout: Duration::from_secs(30), app_data: std::env::var_os("APPDATA").map(PathBuf::from) })
    }

    pub fn child_env(&self) -> Vec<(String, String)> {
        let path = std::env::join_paths(&self.search_dirs).map(|value| value.to_string_lossy().into_owned()).unwrap_or_default();
        vec![("HOME".into(), self.home.to_string_lossy().into_owned()), ("PATH".into(), path)]
    }

    pub fn desktop_config_file(&self) -> Option<PathBuf> {
        desktop_config_file(&self.home, self.app_data.as_deref(), cfg!(windows))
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
    /// The settings file Folio Note edits for agents that have no command line (Claude Desktop).
    pub config_file: Option<String>,
}

fn is_installed(context: &LinkContext, target: &LinkTarget) -> bool {
    match target.kind {
        LinkKind::Cli => context.find(target).is_some(),
        LinkKind::JsonConfig => desktop_link::is_installed(context),
    }
}

fn is_connected(context: &LinkContext, target: &LinkTarget) -> bool {
    match target.kind {
        LinkKind::Cli => load_record(&context.record_file).contains_key(target.id),
        LinkKind::JsonConfig => desktop_link::is_connected(context),
    }
}

fn config_file_text(context: &LinkContext, target: &LinkTarget) -> Option<String> {
    let file = context.desktop_config_file().filter(|_| target.kind == LinkKind::JsonConfig)?;
    Some(file.to_string_lossy().into_owned())
}

fn shown_command_for(context: &LinkContext, target: &LinkTarget) -> String {
    match target.kind {
        LinkKind::Cli => shown_command(target.program, &target.add_args(&context.mcp_path)),
        LinkKind::JsonConfig => String::new(),
    }
}

pub fn link_status(context: &LinkContext, target: &LinkTarget) -> AgentLink {
    AgentLink {
        id: target.id.into(),
        name: target.name.into(),
        program: target.program.into(),
        installed: is_installed(context, target),
        connected: is_connected(context, target),
        server_name: SERVER_NAME.into(),
        mcp_path: context.mcp_path.to_string_lossy().into_owned(),
        command: shown_command_for(context, target),
        rules_file: target.rules_file(&context.home).map(|file| file.to_string_lossy().into_owned()),
        config_file: config_file_text(context, target),
    }
}

pub fn agent_links(context: &LinkContext) -> Vec<AgentLink> {
    LINK_TARGETS.iter().map(|target| link_status(context, target)).collect()
}
