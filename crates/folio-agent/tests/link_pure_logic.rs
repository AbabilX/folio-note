use folio_agent::*;
use std::path::{Path, PathBuf};

const START: &str = "<!-- folio-note:start -->";
const END: &str = "<!-- folio-note:end -->";

#[test]
fn block_is_appended_to_an_empty_file() {
    let text = with_folio_block("");
    assert!(text.starts_with(START));
    assert!(text.trim_end().ends_with(END));
    assert!(text.contains("The `folio` MCP server gives you"));
    assert!(text.contains("Keep notes for this project in Folio Note?"));
    assert!(text.contains("Never put secrets"));
    assert!(text.contains("call the folio `show_preview` tool so Folio Note pops it up in a window; the user decides whether to save it."));
    assert!(has_folio_block(&text));
}

#[test]
fn block_keeps_the_text_around_it() {
    let original = "# My rules\n\nBe kind.\n";
    let text = with_folio_block(original);
    assert!(text.starts_with(original));
    assert_eq!(without_folio_block(&text), original);
}

#[test]
fn adding_twice_gives_one_block() {
    let once = with_folio_block("# Rules\n");
    let twice = with_folio_block(&once);
    assert_eq!(once, twice);
    assert_eq!(twice.matches(START).count(), 1);
}

#[test]
fn an_old_block_is_replaced_in_place() {
    let original = format!("top\n\n{START}\nold words\n{END}\n\nbottom\n");
    let text = with_folio_block(&original);
    assert!(!text.contains("old words"));
    assert!(text.starts_with("top\n\n"));
    assert!(text.ends_with("\n\nbottom\n"));
    assert_eq!(text.matches(START).count(), 1);
}

#[test]
fn removing_leaves_everything_else_untouched() {
    let original = format!("top\n\n{START}\nold\n{END}\n\nbottom\n");
    assert_eq!(without_folio_block(&original), "top\n\nbottom\n");
    assert_eq!(without_folio_block("no block here\n"), "no block here\n");
    assert_eq!(without_folio_block(&with_folio_block("")), "");
}

#[test]
fn windows_line_endings_stay_windows_line_endings() {
    let original = "# Rules\r\nBe kind.\r\n";
    let text = with_folio_block(original);
    assert!(text.starts_with(original));
    assert!(!text.replace("\r\n", "").contains('\n'));
    assert_eq!(without_folio_block(&text), original);
}

#[test]
fn a_start_marker_without_an_end_is_left_alone() {
    let broken = format!("top\n{START}\nhalf\n");
    assert_eq!(without_folio_block(&broken), broken);
    let text = with_folio_block(&broken);
    assert!(text.starts_with(&broken));
    assert!(has_folio_block(&text));
}

#[test]
fn claude_uses_its_own_cli_at_user_scope() {
    let target = find_link_target("claude").unwrap();
    let path = Path::new("/Applications/Folio Note.app/Contents/MacOS/folio-mcp");
    assert_eq!(target.program, "claude");
    assert_eq!(target.add_args(path), ["mcp", "add", "--scope", "user", "folio", "--", "/Applications/Folio Note.app/Contents/MacOS/folio-mcp"]);
    assert_eq!(target.remove_args(), ["mcp", "remove", "--scope", "user", "folio"]);
    assert_eq!(target.rules_file(Path::new("/home/me")), Some(PathBuf::from("/home/me/.claude/CLAUDE.md")));
}

#[test]
fn antigravity_and_gemini_share_the_gemini_rules_file() {
    let path = Path::new("/x/folio-mcp");
    let agy = find_link_target("antigravity").unwrap();
    assert_eq!(agy.program, "agy");
    assert_eq!(agy.add_args(path), ["mcp", "add", "folio", "/x/folio-mcp"]);
    assert_eq!(agy.remove_args(), ["mcp", "remove", "folio"]);
    let gemini = find_link_target("gemini-cli").unwrap();
    assert_eq!(gemini.add_args(path), ["mcp", "add", "--scope", "user", "folio", "/x/folio-mcp"]);
    assert_eq!(gemini.remove_args(), ["mcp", "remove", "--scope", "user", "folio"]);
    let home = Path::new("/home/me");
    assert_eq!(agy.rules_file(home), gemini.rules_file(home));
    assert_eq!(agy.rules_file(home), Some(PathBuf::from("/home/me/.gemini/GEMINI.md")));
}

#[test]
fn the_shown_command_quotes_paths_with_spaces() {
    let target = find_link_target("claude").unwrap();
    let shown = shown_command(target.program, &target.add_args(Path::new("/A B/$x/folio-mcp")));
    assert_eq!(shown, "claude mcp add --scope user folio -- '/A B/$x/folio-mcp'");
    assert_eq!(shown_command("agy", &["it's".to_string()]), "agy 'it'\\''s'");
}

#[test]
fn unknown_agents_are_not_targets() {
    assert!(find_link_target("cursor").is_none());
    let ids: Vec<&str> = LINK_TARGETS.iter().map(|target| target.id).collect();
    assert_eq!(ids, ["claude", "claude-desktop", "antigravity", "gemini-cli"]);
}
