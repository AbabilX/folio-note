use serde_json::Value;

pub fn home_dir() -> Option<String> {
    std::env::var("HOME").ok().map(|home| home.trim_end_matches('/').to_string()).filter(|home| !home.is_empty())
}

pub fn short_path(path: &str, home: Option<&str>) -> String {
    let Some(home) = home else { return path.to_string() };
    if path == home {
        return "~".into();
    }
    match path.strip_prefix(home).and_then(|rest| rest.strip_prefix('/')) {
        Some(rest) => format!("~/{rest}"),
        None => path.to_string(),
    }
}

fn climbed_tail(token: &str) -> Option<&str> {
    let mut rest = token;
    while let Some(next) = rest.strip_prefix("../").or_else(|| rest.strip_prefix("./")) {
        rest = next;
    }
    (rest.len() < token.len() && !rest.is_empty()).then_some(rest)
}

fn tidy_token(token: &str, locations: &[String], home: Option<&str>) -> String {
    if let Some(tail) = climbed_tail(token) {
        let ending = format!("/{tail}");
        return match locations.iter().find(|path| path.ends_with(&ending)) {
            Some(path) => short_path(path, home),
            None => format!("…/{tail}"),
        };
    }
    if token.starts_with('/') {
        return short_path(token, home);
    }
    token.to_string()
}

pub fn tidy_title(title: &str, locations: &[String], home: Option<&str>) -> String {
    title.split(' ').map(|token| tidy_token(token, locations, home)).collect::<Vec<_>>().join(" ")
}

pub fn tidy_input(value: &Value, home: Option<&str>) -> Value {
    match value {
        Value::String(text) if text.starts_with('/') => Value::String(short_path(text, home)),
        Value::Array(items) => Value::Array(items.iter().map(|item| tidy_input(item, home)).collect()),
        Value::Object(fields) => Value::Object(fields.iter().map(|(key, field)| (key.clone(), tidy_input(field, home))).collect()),
        other => other.clone(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    const HOME: Option<&str> = Some("/Users/sam");

    #[test]
    fn home_paths_become_tilde_paths() {
        assert_eq!(short_path("/Users/sam/notes/a.md", HOME), "~/notes/a.md");
        assert_eq!(short_path("/Users/samuel/a.md", HOME), "/Users/samuel/a.md");
        assert_eq!(short_path("/etc/hosts", HOME), "/etc/hosts");
        assert_eq!(short_path("/Users/sam/a", None), "/Users/sam/a");
    }

    #[test]
    fn titles_with_climbing_relative_paths_use_the_real_location() {
        let locations = vec!["/Users/sam/Documents/plan.md".to_string()];
        assert_eq!(tidy_title("Read ../../../Documents/plan.md", &locations, HOME), "Read ~/Documents/plan.md");
        assert_eq!(tidy_title("Read ../../secret/x.md", &[], HOME), "Read …/secret/x.md");
        assert_eq!(tidy_title("Edit /Users/sam/a.md now", &[], HOME), "Edit ~/a.md now");
        assert_eq!(tidy_title("Run ls -la", &[], HOME), "Run ls -la");
    }

    #[test]
    fn inputs_hide_the_home_folder_everywhere() {
        let input = json!({ "Path": "/Users/sam/x.md", "list": ["/Users/sam/y"], "n": 3, "text": "plain" });
        assert_eq!(tidy_input(&input, HOME), json!({ "Path": "~/x.md", "list": ["~/y"], "n": 3, "text": "plain" }));
    }
}
