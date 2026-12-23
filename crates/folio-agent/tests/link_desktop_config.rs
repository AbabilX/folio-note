use folio_agent::*;
use std::path::{Path, PathBuf};
use std::time::Duration;

struct Sandbox {
    root: PathBuf,
    context: LinkContext,
}

impl Sandbox {
    fn new(label: &str, claude_folder_exists: bool) -> Sandbox {
        let root = std::env::temp_dir().join(format!("folio-desktop-{label}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&root);
        let home = root.join("home");
        std::fs::create_dir_all(&home).unwrap();
        let context = LinkContext {
            home: home.clone(),
            mcp_path: root.join("Folio Note.app/Contents/MacOS/folio-mcp"),
            record_file: root.join("data/agent-links.json"),
            search_dirs: Vec::new(),
            timeout: Duration::from_secs(5),
            app_data: Some(root.join("roaming")),
        };
        let sandbox = Sandbox { root, context };
        if claude_folder_exists {
            std::fs::create_dir_all(sandbox.config_file().parent().unwrap()).unwrap();
        }
        sandbox
    }

    fn config_file(&self) -> PathBuf {
        self.context.desktop_config_file().unwrap()
    }

    fn write_config(&self, text: &str) {
        std::fs::write(self.config_file(), text).unwrap();
    }

    fn config(&self) -> serde_json::Value {
        serde_json::from_str(&std::fs::read_to_string(self.config_file()).unwrap()).unwrap()
    }
}

impl Drop for Sandbox {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.root);
    }
}

fn desktop(sandbox: &Sandbox) -> AgentLink {
    agent_links(&sandbox.context).into_iter().find(|link| link.id == "claude-desktop").unwrap()
}

#[test]
fn the_config_folder_is_chosen_by_system() {
    let home = Path::new("/Users/me");
    let roaming = Path::new("C:\\Users\\me\\AppData\\Roaming");
    assert_eq!(
        desktop_config_file(home, Some(roaming), false),
        Some(PathBuf::from("/Users/me/Library/Application Support/Claude/claude_desktop_config.json"))
    );
    assert_eq!(desktop_config_file(home, Some(roaming), true), Some(roaming.join("Claude").join("claude_desktop_config.json")));
    assert_eq!(desktop_config_file(home, None, true), None);
}

#[test]
fn claude_desktop_is_a_target_without_cli_or_rules_file() {
    let target = find_link_target("claude-desktop").unwrap();
    assert_eq!(target.name, "Claude Desktop");
    assert_eq!(target.kind, LinkKind::JsonConfig);
    assert_eq!(target.rules_file(Path::new("/home/me")), None);
}

#[test]
fn detected_only_when_the_claude_folder_exists() {
    let missing = Sandbox::new("detect-missing", false);
    assert!(!desktop(&missing).installed);
    let present = Sandbox::new("detect-present", true);
    let link = desktop(&present);
    assert!(link.installed && !link.connected);
    assert_eq!(link.config_file, Some(present.config_file().to_string_lossy().into_owned()));
}

#[test]
fn connect_creates_the_file_when_missing() {
    let sandbox = Sandbox::new("create", true);
    let after = connect_agent(&sandbox.context, "claude-desktop").unwrap();
    assert!(after.connected);
    let mcp = sandbox.context.mcp_path.to_string_lossy().into_owned();
    assert_eq!(sandbox.config(), serde_json::json!({"mcpServers": {"folio": {"command": mcp, "args": []}}}));
}

#[test]
fn connect_keeps_every_other_key_server_and_the_order() {
    let sandbox = Sandbox::new("merge", true);
    sandbox.write_config(r#"{"zeta": {"deep": [1, 2.5, null]}, "mcpServers": {"other": {"command": "x", "env": {"A": "1"}}}, "alpha": true}"#);
    connect_agent(&sandbox.context, "claude-desktop").unwrap();
    let config = sandbox.config();
    assert_eq!(config["zeta"], serde_json::json!({"deep": [1, 2.5, null]}));
    assert_eq!(config["alpha"], true);
    assert_eq!(config["mcpServers"]["other"], serde_json::json!({"command": "x", "env": {"A": "1"}}));
    assert!(config["mcpServers"]["folio"]["command"].is_string());
    let keys: Vec<&String> = config.as_object().unwrap().keys().collect();
    assert_eq!(keys, ["zeta", "mcpServers", "alpha"]);
    let backups = std::fs::read_dir(sandbox.config_file().parent().unwrap()).unwrap().count();
    assert_eq!(backups, 2);
}

#[test]
fn an_invalid_file_is_refused_and_not_touched() {
    let sandbox = Sandbox::new("invalid", true);
    for broken in ["{ \"mcpServers\": ", "[1, 2]", "{\"mcpServers\": []}", "{\"a\": 1,}"] {
        sandbox.write_config(broken);
        let error = connect_agent(&sandbox.context, "claude-desktop").unwrap_err();
        assert!(error.contains("claude_desktop_config.json"), "{error}");
        assert_eq!(std::fs::read_to_string(sandbox.config_file()).unwrap(), broken);
        assert_eq!(std::fs::read_to_string(sandbox.config_file()).unwrap(), broken);
    }
}

#[test]
fn disconnect_refuses_an_invalid_file_and_leaves_it_alone() {
    let sandbox = Sandbox::new("invalid-disconnect", true);
    for broken in ["{ \"mcpServers\": ", "[1, 2]"] {
        sandbox.write_config(broken);
        assert!(disconnect_agent(&sandbox.context, "claude-desktop").is_err());
        assert_eq!(std::fs::read_to_string(sandbox.config_file()).unwrap(), broken);
    }
}

#[test]
fn connect_without_the_claude_folder_changes_nothing() {
    let sandbox = Sandbox::new("no-folder", false);
    let error = connect_agent(&sandbox.context, "claude-desktop").unwrap_err();
    assert!(error.contains("not installed"));
    assert!(!sandbox.config_file().parent().unwrap().exists());
}

#[test]
fn an_empty_file_is_treated_as_an_empty_object() {
    let sandbox = Sandbox::new("empty", true);
    sandbox.write_config("  \n");
    connect_agent(&sandbox.context, "claude-desktop").unwrap();
    assert!(desktop(&sandbox).connected);
}

#[test]
fn connected_means_the_entry_exists_and_the_path_matches() {
    let sandbox = Sandbox::new("status", true);
    sandbox.write_config(r#"{"mcpServers": {"folio": {"command": "/old/place/folio-mcp", "args": []}}}"#);
    assert!(!desktop(&sandbox).connected);
    connect_agent(&sandbox.context, "claude-desktop").unwrap();
    assert!(desktop(&sandbox).connected);
    assert_eq!(sandbox.config()["mcpServers"]["folio"]["command"], sandbox.context.mcp_path.to_string_lossy().as_ref());
}

#[test]
fn disconnect_removes_only_the_folio_entry() {
    let sandbox = Sandbox::new("disconnect", true);
    sandbox.write_config(r#"{"theme": "dark", "mcpServers": {"other": {"command": "x"}}}"#);
    connect_agent(&sandbox.context, "claude-desktop").unwrap();
    let after = disconnect_agent(&sandbox.context, "claude-desktop").unwrap();
    assert!(!after.connected);
    assert_eq!(sandbox.config(), serde_json::json!({"theme": "dark", "mcpServers": {"other": {"command": "x"}}}));
}

#[test]
fn disconnect_with_no_file_or_no_entry_is_fine_and_writes_nothing() {
    let sandbox = Sandbox::new("disconnect-none", true);
    disconnect_agent(&sandbox.context, "claude-desktop").unwrap();
    assert!(!sandbox.config_file().exists());
    sandbox.write_config("{\"a\":1}");
    disconnect_agent(&sandbox.context, "claude-desktop").unwrap();
    assert_eq!(std::fs::read_to_string(sandbox.config_file()).unwrap(), "{\"a\":1}");
}

#[test]
fn claude_desktop_never_touches_the_rules_files() {
    let sandbox = Sandbox::new("no-rules", true);
    connect_agent(&sandbox.context, "claude-desktop").unwrap();
    assert!(!sandbox.context.home.join(".claude").exists());
    assert!(!sandbox.context.home.join(".gemini").exists());
}
