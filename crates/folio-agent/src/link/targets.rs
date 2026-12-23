use std::path::{Path, PathBuf};

pub const SERVER_NAME: &str = "folio";

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum LinkKind {
    /// Registered by running the agent's own command line (`claude mcp add ...`).
    Cli,
    /// Registered by editing the agent's JSON settings file (Claude Desktop).
    JsonConfig,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct LinkTarget {
    pub id: &'static str,
    pub name: &'static str,
    pub kind: LinkKind,
    pub program: &'static str,
    add_before_name: &'static [&'static str],
    add_after_name: &'static [&'static str],
    remove_flags: &'static [&'static str],
    rules_file: Option<&'static str>,
}

const CLAUDE: LinkTarget = LinkTarget {
    id: "claude",
    name: "Claude Code",
    kind: LinkKind::Cli,
    program: "claude",
    add_before_name: &["--scope", "user"],
    add_after_name: &["--"],
    remove_flags: &["--scope", "user"],
    rules_file: Some(".claude/CLAUDE.md"),
};

const ANTIGRAVITY: LinkTarget = LinkTarget {
    id: "antigravity",
    name: "Antigravity",
    kind: LinkKind::Cli,
    program: "agy",
    add_before_name: &[],
    add_after_name: &[],
    remove_flags: &[],
    rules_file: Some(".gemini/GEMINI.md"),
};

const GEMINI_CLI: LinkTarget = LinkTarget {
    id: "gemini-cli",
    name: "Gemini CLI",
    kind: LinkKind::Cli,
    program: "gemini",
    add_before_name: &["--scope", "user"],
    add_after_name: &[],
    remove_flags: &["--scope", "user"],
    rules_file: Some(".gemini/GEMINI.md"),
};

const CLAUDE_DESKTOP: LinkTarget = LinkTarget {
    id: "claude-desktop",
    name: "Claude Desktop",
    kind: LinkKind::JsonConfig,
    program: "",
    add_before_name: &[],
    add_after_name: &[],
    remove_flags: &[],
    rules_file: None,
};

pub const LINK_TARGETS: [LinkTarget; 4] = [CLAUDE, CLAUDE_DESKTOP, ANTIGRAVITY, GEMINI_CLI];

pub fn find_link_target(id: &str) -> Option<&'static LinkTarget> {
    LINK_TARGETS.iter().find(|target| target.id == id)
}

fn owned(words: &[&str]) -> Vec<String> {
    words.iter().map(|word| word.to_string()).collect()
}

impl LinkTarget {
    pub fn add_args(&self, mcp_path: &Path) -> Vec<String> {
        let mut args = owned(&["mcp", "add"]);
        args.extend(owned(self.add_before_name));
        args.push(SERVER_NAME.into());
        args.extend(owned(self.add_after_name));
        args.push(mcp_path.to_string_lossy().into_owned());
        args
    }

    pub fn remove_args(&self) -> Vec<String> {
        let mut args = owned(&["mcp", "remove"]);
        args.extend(owned(self.remove_flags));
        args.push(SERVER_NAME.into());
        args
    }

    pub fn rules_file(&self, home: &Path) -> Option<PathBuf> {
        self.rules_file.map(|relative| home.join(relative))
    }
}

fn shell_word(word: &str) -> String {
    let plain = !word.is_empty() && word.chars().all(|c| c.is_ascii_alphanumeric() || "-_./=:@".contains(c));
    if plain { word.to_string() } else { format!("'{}'", word.replace('\'', "'\\''")) }
}

pub fn shown_command(program: &str, args: &[String]) -> String {
    std::iter::once(program.to_string()).chain(args.iter().map(|arg| shell_word(arg))).collect::<Vec<_>>().join(" ")
}
