use serde::Serialize;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Platform {
    Windows,
    Unix,
}

pub const CURRENT_PLATFORM: Platform = if cfg!(target_os = "windows") { Platform::Windows } else { Platform::Unix };

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Transport {
    ClaudeSdk,
    Acp,
    #[serde(rename = "openrouter")]
    OpenRouter,
    #[serde(rename = "chatgpt")]
    ChatGpt,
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
    pub install_unix: &'static [InstallHint],
    pub install_windows: &'static [InstallHint],
    pub login_command: &'static str,
    pub setup: &'static str,
    pub setup_unix: &'static str,
    pub setup_windows: &'static str,
    pub docs_url: &'static str,
    pub env_secrets: &'static [&'static str],
}

impl AgentSpec {
    pub fn install_for(&self, platform: Platform) -> &'static [InstallHint] {
        match platform {
            Platform::Windows => self.install_windows,
            Platform::Unix => self.install_unix,
        }
    }

    pub fn setup_for(&self, platform: Platform) -> &'static str {
        match platform {
            Platform::Windows => self.setup_windows,
            Platform::Unix => self.setup_unix,
        }
    }
}

const CLAUDE_INSTALL_UNIX: &[InstallHint] = &[
    InstallHint { label: "Install script", command: "curl -fsSL https://claude.ai/install.sh | bash", recommended: true },
    InstallHint { label: "Homebrew", command: "brew install --cask claude-code", recommended: false },
    InstallHint { label: "npm", command: "npm install -g @anthropic-ai/claude-code", recommended: false },
];

const CLAUDE_INSTALL_WINDOWS: &[InstallHint] = &[
    InstallHint { label: "PowerShell", command: "irm https://claude.ai/install.ps1 | iex", recommended: true },
    InstallHint { label: "npm", command: "npm install -g @anthropic-ai/claude-code", recommended: false },
];

const CLAUDE_SETUP_UNIX: &str = "Install Claude Code, then sign in with your Claude account (or run `claude auth login` in Terminal).";
const CLAUDE_SETUP_WINDOWS: &str = "Install Claude Code, then sign in with your Claude account (or run `claude auth login` in PowerShell).";

const CLAUDE: AgentSpec = AgentSpec {
    id: "claude",
    name: "Claude Code",
    description: "Your installed Claude Code with its own sign-in, subscription, settings and newest models",
    program: "claude",
    transport: Transport::ClaudeSdk,
    acp_args: &[],
    version_args: &["--version"],
    install: if cfg!(target_os = "windows") { CLAUDE_INSTALL_WINDOWS } else { CLAUDE_INSTALL_UNIX },
    install_unix: CLAUDE_INSTALL_UNIX,
    install_windows: CLAUDE_INSTALL_WINDOWS,
    login_command: "claude auth login",
    setup: if cfg!(target_os = "windows") { CLAUDE_SETUP_WINDOWS } else { CLAUDE_SETUP_UNIX },
    setup_unix: CLAUDE_SETUP_UNIX,
    setup_windows: CLAUDE_SETUP_WINDOWS,
    docs_url: "https://docs.anthropic.com/en/docs/claude-code",
    env_secrets: &[],
};

const GEMINI_INSTALL_UNIX: &[InstallHint] = &[
    InstallHint { label: "Install script", command: "curl -fsSL https://antigravity.google/cli/install.sh | bash", recommended: true },
];

const GEMINI_INSTALL_WINDOWS: &[InstallHint] = &[
    InstallHint { label: "PowerShell", command: "irm https://antigravity.google/cli/install.ps1 | iex", recommended: true },
];

const GEMINI_SETUP_UNIX: &str = "Install Antigravity CLI, then continue with your Google account (or run `agy login` in Terminal).";
const GEMINI_SETUP_WINDOWS: &str = "Install Antigravity CLI, then continue with your Google account (or run `agy login` in PowerShell).";

const GEMINI: AgentSpec = AgentSpec {
    id: "gemini",
    name: "Antigravity",
    description: "Your installed Antigravity CLI with your own Google sign-in, subscription, settings and newest Gemini models",
    program: "agy",
    transport: Transport::Acp,
    acp_args: &["acp"],
    version_args: &["--version"],
    install: if cfg!(target_os = "windows") { GEMINI_INSTALL_WINDOWS } else { GEMINI_INSTALL_UNIX },
    install_unix: GEMINI_INSTALL_UNIX,
    install_windows: GEMINI_INSTALL_WINDOWS,
    login_command: "agy login",
    setup: if cfg!(target_os = "windows") { GEMINI_SETUP_WINDOWS } else { GEMINI_SETUP_UNIX },
    setup_unix: GEMINI_SETUP_UNIX,
    setup_windows: GEMINI_SETUP_WINDOWS,
    docs_url: "https://antigravity.google/docs",
    env_secrets: &[],
};

const OPENROUTER_SETUP: &str = "Paste your OpenRouter API key, then pick a model. Folio Note sends your messages and the notes the agent reads to OpenRouter.";

const OPENROUTER: AgentSpec = AgentSpec {
    id: "openrouter",
    name: "OpenRouter",
    description: "Many models (Claude, GPT, Gemini and more) with your own OpenRouter API key",
    program: "",
    transport: Transport::OpenRouter,
    acp_args: &[],
    version_args: &[],
    install: &[],
    install_unix: &[],
    install_windows: &[],
    login_command: "",
    setup: OPENROUTER_SETUP,
    setup_unix: OPENROUTER_SETUP,
    setup_windows: OPENROUTER_SETUP,
    docs_url: "https://openrouter.ai/docs",
    env_secrets: &[],
};

const CHATGPT_SETUP: &str = "Continue with ChatGPT, then pick a model. Folio Note sends your messages and the notes the agent reads to OpenAI.";

const CHATGPT: AgentSpec = AgentSpec {
    id: "chatgpt",
    name: "ChatGPT",
    description: "Your own ChatGPT plan, with your ChatGPT sign-in",
    program: "",
    transport: Transport::ChatGpt,
    acp_args: &[],
    version_args: &[],
    install: &[],
    install_unix: &[],
    install_windows: &[],
    login_command: "",
    setup: CHATGPT_SETUP,
    setup_unix: CHATGPT_SETUP,
    setup_windows: CHATGPT_SETUP,
    docs_url: "https://chatgpt.com/settings/usage",
    env_secrets: &[],
};

pub const CATALOG: [AgentSpec; 4] = [CLAUDE, GEMINI, OPENROUTER, CHATGPT];

pub fn find_spec(id: &str) -> Option<&'static AgentSpec> {
    CATALOG.iter().find(|spec| spec.id == id)
}
