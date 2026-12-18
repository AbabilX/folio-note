use serde::Serialize;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Transport {
    ClaudeSdk,
    Acp,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
pub struct InstallHint {
    pub label: &'static str,
    pub command: &'static str,
    pub recommended: bool,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct AgentSpec {
    pub id: &'static str,
    pub name: &'static str,
    pub description: &'static str,
    pub program: &'static str,
    pub transport: Transport,
    pub acp_args: &'static [&'static str],
    pub version_args: &'static [&'static str],
    pub install: &'static [InstallHint],
    pub login_command: &'static str,
    pub setup: &'static str,
    pub docs_url: &'static str,
    pub env_secrets: &'static [&'static str],
}

const CLAUDE: AgentSpec = AgentSpec {
    id: "claude",
    name: "Claude Code",
    description: "Your installed Claude Code with its own sign-in, subscription, settings and newest models",
    program: "claude",
    transport: Transport::ClaudeSdk,
    acp_args: &[],
    version_args: &["--version"],
    install: &[
        InstallHint { label: "Install script", command: "curl -fsSL https://claude.ai/install.sh | bash", recommended: true },
        InstallHint { label: "Homebrew", command: "brew install --cask claude-code", recommended: false },
        InstallHint { label: "npm", command: "npm install -g @anthropic-ai/claude-code", recommended: false },
    ],
    login_command: "claude",
    setup: "Install Claude Code, run `claude` once in Terminal and sign in with /login. Cairn then uses that sign-in.",
    docs_url: "https://docs.anthropic.com/en/docs/claude-code",
    env_secrets: &[],
};

const GEMINI: AgentSpec = AgentSpec {
    id: "gemini",
    name: "Gemini CLI",
    description: "Gemini CLI over the Agent Client Protocol, with a Gemini API key or a Code Assist Enterprise account",
    program: "gemini",
    transport: Transport::Acp,
    acp_args: &["--acp"],
    version_args: &["--version"],
    install: &[
        InstallHint { label: "npm", command: "npm install -g @google/gemini-cli", recommended: true },
        InstallHint { label: "Homebrew", command: "brew install gemini-cli", recommended: false },
    ],
    login_command: "gemini",
    setup: "Install Gemini CLI, then save a Gemini API key (GEMINI_API_KEY) in Cairn. Google Cloud / Enterprise accounts can save GOOGLE_CLOUD_PROJECT and log in with Google.",
    docs_url: "https://geminicli.com/docs/",
    env_secrets: &["GEMINI_API_KEY", "GOOGLE_CLOUD_PROJECT"],
};

pub const CATALOG: [AgentSpec; 2] = [CLAUDE, GEMINI];

pub fn find_spec(id: &str) -> Option<&'static AgentSpec> {
    CATALOG.iter().find(|spec| spec.id == id)
}
