#![cfg(unix)]

use folio_agent::*;
use std::os::unix::fs::PermissionsExt;
use std::path::{Path, PathBuf};
use std::time::Duration;

const FAKE_CLI: &str = r#"#!/bin/sh
name=$(basename "$0")
printf '%s' "$name" >> "$HOME/calls.log"
for arg in "$@"; do printf ' [%s]' "$arg" >> "$HOME/calls.log"; done
echo >> "$HOME/calls.log"
state="$HOME/.fake-$name-folio"
case "$2" in
  add)
    if [ -f "$state" ] && [ "$name" = claude ]; then echo "MCP server folio already exists in user config" >&2; exit 1; fi
    touch "$state" ;;
  remove)
    if [ ! -f "$state" ]; then echo "No MCP server found with name: folio" >&2; exit 1; fi
    rm "$state" ;;
esac
"#;

struct Sandbox {
    root: PathBuf,
    context: LinkContext,
}

impl Sandbox {
    fn new(label: &str, programs: &[&str]) -> Sandbox {
        let root = std::env::temp_dir().join(format!("folio-link-{label}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&root);
        let home = root.join("home");
        let bin = root.join("bin with space");
        std::fs::create_dir_all(&home).unwrap();
        std::fs::create_dir_all(&bin).unwrap();
        for program in programs {
            write_script(&bin.join(program), FAKE_CLI);
        }
        let context = LinkContext {
            home,
            mcp_path: root.join("Folio Note.app/Contents/MacOS/folio-mcp"),
            record_file: root.join("data/agent-links.json"),
            search_dirs: vec![bin, PathBuf::from("/usr/bin"), PathBuf::from("/bin")],
            timeout: Duration::from_secs(5),
            app_data: None,
        };
        Sandbox { root, context }
    }

    fn calls(&self) -> String {
        std::fs::read_to_string(self.context.home.join("calls.log")).unwrap_or_default()
    }

    fn read(&self, relative: &str) -> String {
        std::fs::read_to_string(self.context.home.join(relative)).unwrap_or_default()
    }
}

impl Drop for Sandbox {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.root);
    }
}

fn write_script(path: &Path, body: &str) {
    std::fs::write(path, body).unwrap();
    std::fs::set_permissions(path, std::fs::Permissions::from_mode(0o755)).unwrap();
}

fn link<'a>(links: &'a [AgentLink], id: &str) -> &'a AgentLink {
    links.iter().find(|link| link.id == id).unwrap()
}

#[test]
fn status_shows_installed_and_connected() {
    let sandbox = Sandbox::new("status", &["claude"]);
    let links = agent_links(&sandbox.context);
    assert!(link(&links, "claude").installed);
    assert!(!link(&links, "claude").connected);
    assert!(!link(&links, "antigravity").installed);
    assert!(link(&links, "claude").command.contains("'"));
}

#[test]
fn connect_registers_the_server_and_adds_the_block() {
    let sandbox = Sandbox::new("connect", &["claude"]);
    std::fs::create_dir_all(sandbox.context.home.join(".claude")).unwrap();
    std::fs::write(sandbox.context.home.join(".claude/CLAUDE.md"), "# Mine\n").unwrap();
    let after = connect_agent(&sandbox.context, "claude").unwrap();
    assert!(after.connected);
    let mcp = sandbox.context.mcp_path.to_string_lossy().into_owned();
    assert_eq!(sandbox.calls(), format!("claude [mcp] [add] [--scope] [user] [folio] [--] [{mcp}]\n"));
    let rules = sandbox.read(".claude/CLAUDE.md");
    assert!(rules.starts_with("# Mine\n"));
    assert!(has_folio_block(&rules));
    let backups = std::fs::read_dir(sandbox.context.home.join(".claude")).unwrap().count();
    assert_eq!(backups, 2);
    assert!(link(&agent_links(&sandbox.context), "claude").connected);
}

#[test]
fn connecting_again_replaces_and_keeps_one_block() {
    let sandbox = Sandbox::new("again", &["claude"]);
    connect_agent(&sandbox.context, "claude").unwrap();
    connect_agent(&sandbox.context, "claude").unwrap();
    assert_eq!(sandbox.read(".claude/CLAUDE.md").matches("folio-note:start").count(), 1);
    assert!(sandbox.calls().contains("claude [mcp] [remove] [--scope] [user] [folio]"));
}

#[test]
fn disconnect_removes_only_what_was_added() {
    let sandbox = Sandbox::new("disconnect", &["claude"]);
    std::fs::create_dir_all(sandbox.context.home.join(".claude")).unwrap();
    std::fs::write(sandbox.context.home.join(".claude/CLAUDE.md"), "# Mine\n").unwrap();
    connect_agent(&sandbox.context, "claude").unwrap();
    let after = disconnect_agent(&sandbox.context, "claude").unwrap();
    assert!(!after.connected);
    assert_eq!(sandbox.read(".claude/CLAUDE.md"), "# Mine\n");
    assert!(sandbox.calls().ends_with("claude [mcp] [remove] [--scope] [user] [folio]\n"));
}

#[test]
fn shared_gemini_rules_stay_while_another_agent_uses_them() {
    let sandbox = Sandbox::new("shared", &["agy", "gemini"]);
    connect_agent(&sandbox.context, "antigravity").unwrap();
    connect_agent(&sandbox.context, "gemini-cli").unwrap();
    assert_eq!(sandbox.read(".gemini/GEMINI.md").matches("folio-note:start").count(), 1);
    disconnect_agent(&sandbox.context, "antigravity").unwrap();
    assert!(has_folio_block(&sandbox.read(".gemini/GEMINI.md")));
    disconnect_agent(&sandbox.context, "gemini-cli").unwrap();
    assert!(!has_folio_block(&sandbox.read(".gemini/GEMINI.md")));
}

#[test]
fn a_missing_cli_changes_nothing() {
    let sandbox = Sandbox::new("missing", &[]);
    let error = connect_agent(&sandbox.context, "claude").unwrap_err();
    assert!(error.contains("not installed"));
    assert!(!sandbox.context.home.join(".claude").exists());
    assert!(!sandbox.context.record_file.exists());
}

#[test]
fn a_failing_cli_shows_its_error_and_changes_nothing() {
    let sandbox = Sandbox::new("failing", &[]);
    write_script(&sandbox.context.search_dirs[0].join("claude"), "#!/bin/sh\necho 'config is locked' >&2\nexit 3\n");
    let error = connect_agent(&sandbox.context, "claude").unwrap_err();
    assert!(error.contains("config is locked"));
    assert!(!sandbox.context.home.join(".claude/CLAUDE.md").exists());
}

#[test]
fn a_hanging_cli_is_stopped() {
    let sandbox = Sandbox::new("hanging", &[]);
    let script = sandbox.context.search_dirs[0].join("claude");
    write_script(&script, "#!/bin/sh\nsleep 30\n");
    let error = run_cli(&script, &[], &[], Duration::from_millis(300)).unwrap_err();
    assert!(error.contains("did not finish"));
}

#[test]
fn a_symlinked_rules_file_keeps_its_link() {
    let sandbox = Sandbox::new("symlink", &["claude"]);
    let real = sandbox.root.join("dotfiles/CLAUDE.md");
    std::fs::create_dir_all(real.parent().unwrap()).unwrap();
    std::fs::write(&real, "# Dotfiles\n").unwrap();
    std::fs::create_dir_all(sandbox.context.home.join(".claude")).unwrap();
    std::os::unix::fs::symlink(&real, sandbox.context.home.join(".claude/CLAUDE.md")).unwrap();
    connect_agent(&sandbox.context, "claude").unwrap();
    assert!(std::fs::symlink_metadata(sandbox.context.home.join(".claude/CLAUDE.md")).unwrap().file_type().is_symlink());
    assert!(has_folio_block(&std::fs::read_to_string(&real).unwrap()));
}

#[test]
fn a_rules_file_that_cannot_be_written_undoes_the_server() {
    let sandbox = Sandbox::new("rollback", &["claude"]);
    std::fs::write(sandbox.context.home.join(".claude"), "a file, not a folder").unwrap();
    assert!(connect_agent(&sandbox.context, "claude").is_err());
    assert!(sandbox.calls().ends_with("claude [mcp] [remove] [--scope] [user] [folio]\n"));
    assert!(!link(&agent_links(&sandbox.context), "claude").connected);
}

#[test]
fn disconnect_still_cleans_up_when_the_server_was_removed_by_hand() {
    let sandbox = Sandbox::new("by-hand", &["claude"]);
    connect_agent(&sandbox.context, "claude").unwrap();
    std::fs::remove_file(sandbox.context.home.join(".fake-claude-folio")).unwrap();
    disconnect_agent(&sandbox.context, "claude").unwrap();
    assert!(!has_folio_block(&sandbox.read(".claude/CLAUDE.md")));
}

#[test]
fn connecting_again_refreshes_an_old_rules_block() {
    let sandbox = Sandbox::new("refresh", &["claude"]);
    std::fs::create_dir_all(sandbox.context.home.join(".claude")).unwrap();
    std::fs::write(sandbox.context.home.join(".claude/CLAUDE.md"), "top\n\n<!-- folio-note:start -->\nold words\n<!-- folio-note:end -->\n").unwrap();
    connect_agent(&sandbox.context, "claude").unwrap();
    let rules = sandbox.read(".claude/CLAUDE.md");
    assert!(!rules.contains("old words"));
    assert!(rules.contains("show_preview"));
    assert_eq!(rules.matches("folio-note:start").count(), 1);
}
