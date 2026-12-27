//! Every person has a mark that is in their email, notes and messages. Finding
//! someone else's mark anywhere means that two people were mixed up.
use std::path::Path;

pub fn mark(user: usize) -> String {
    format!("zq{user:05}q")
}

pub fn foreign_mark(text: &str, user: usize) -> Option<String> {
    let mine = mark(user);
    let is_mark = |at: usize| text.get(at..at + 8).filter(|found| found.ends_with('q') && found[2..7].bytes().all(|byte| byte.is_ascii_digit()));
    text.match_indices("zq").filter_map(|(at, _)| is_mark(at)).find(|found| *found != mine).map(str::to_string)
}

/// The first letters of the ID tokens here: `{"alg` and `{"aud`. Shorter ones
/// also turn up by chance in the random bytes of a database file.
const ID_TOKEN: [&str; 2] = ["eyJhbGci", "eyJhdWQi"];

pub fn has_token(text: &str) -> bool {
    let numbered = |word: &str| text.match_indices(word).any(|(at, _)| text[at + word.len()..].starts_with(|c: char| c.is_ascii_digit()));
    numbered("access-") || numbered("refresh-") || ID_TOKEN.iter().any(|start| text.contains(start))
}

/// The sign-in file is whole and only its owner can read it.
pub fn token_file(dir: &Path) -> Result<(), String> {
    use std::os::unix::fs::PermissionsExt;
    let path = dir.join("chatgpt.json");
    let text = std::fs::read_to_string(&path).map_err(|error| format!("chatgpt.json: {error}"))?;
    serde_json::from_str::<serde_json::Value>(&text).map_err(|error| format!("chatgpt.json is damaged: {error}"))?;
    let mode = std::fs::metadata(&path).map_err(|error| error.to_string())?.permissions().mode() & 0o777;
    if mode == 0o600 { Ok(()) } else { Err(format!("chatgpt.json has mode {mode:o}")) }
}

/// Reads every file of a person: nobody else's mark, and a token only where it
/// belongs, and only while signed in.
pub fn whole_folder(dir: &Path, user: usize, signed_in: bool) -> Vec<String> {
    let mut problems = Vec::new();
    let Ok(entries) = std::fs::read_dir(dir) else { return vec![format!("user {user}: the folder is gone")] };
    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_dir() {
            problems.extend(whole_folder(&path, user, false));
            continue;
        }
        let name = entry.file_name().to_string_lossy().into_owned();
        let text = String::from_utf8_lossy(&std::fs::read(&path).unwrap_or_default()).into_owned();
        if let Some(other) = foreign_mark(&text, user) {
            problems.push(format!("user {user}: {name} holds {other}"));
        }
        if has_token(&text) && !(signed_in && name == "chatgpt.json") {
            problems.push(format!("user {user}: {name} holds a token"));
        }
        if name.contains("partial") {
            problems.push(format!("user {user}: {name} was left behind"));
        }
    }
    problems
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_checks_can_see_a_mix_up_and_a_token() {
        assert_eq!(foreign_mark("zq00007q and zq00008q", 7).as_deref(), Some("zq00008q"));
        assert_eq!(foreign_mark("zq00007q zq zqabcdeq", 7), None);
        let id_token = crate::signing::sign(&serde_json::json!({ "aud": "a" }));
        assert!(id_token.split('.').take(2).all(has_token));
        assert!(has_token("x access-7-1") && has_token("refresh-7") && !has_token("access-mode"));
    }
}
