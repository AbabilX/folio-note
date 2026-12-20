use super::numbered::text_lines;
use super::target::Target;
use super::{Context, args};
use serde_json::Value;

fn checkbox(line: &str) -> Option<(usize, bool)> {
    let body_start = line.len() - line.trim_start_matches([' ', '>']).len();
    let rest = &line[body_start..];
    let bytes = rest.as_bytes();
    let is_marker = rest.starts_with("- [") || rest.starts_with("* [");
    if !is_marker || bytes.len() < 5 || !matches!(bytes[3], b' ' | b'x' | b'X') || bytes[4] != b']' {
        return None;
    }
    Some((body_start, bytes[3] != b' '))
}

pub fn with_checkbox(line: &str, checked: bool) -> Option<String> {
    let (body_start, _) = checkbox(line)?;
    let rest = &line[body_start..];
    let mark = if checked { "x" } else { " " };
    Some(format!("{}{}{mark}{}", &line[..body_start], &rest[..3], &rest[4..]))
}

pub fn task_of(line: &str) -> Option<(bool, &str)> {
    let (body_start, checked) = checkbox(line)?;
    Some((checked, line[body_start + 5..].trim()))
}

pub fn set_task(context: &Context, arguments: &Value) -> Result<String, String> {
    let target = Target::load(context, arguments)?;
    let line = args::id(arguments, "line")?;
    let checked = args::optional_bool(arguments, "checked")?.ok_or("checked is required (true or false)")?;
    let lines = text_lines(&target.text);
    let index = usize::try_from(line - 1).ok().filter(|index| *index < lines.len());
    let Some(index) = index else {
        return Err(format!("{} has {} lines; line {line} does not exist", target.label(), lines.len()));
    };
    let Some(changed) = with_checkbox(lines[index], checked) else {
        return Err(format!("line {line} is not a task item (- [ ] or - [x]): {}", lines[index]));
    };
    target.check_revision(arguments, index + 1, index + 1)?;
    target.replace_lines(context, index, 1, &[changed], "set_task")
}

#[cfg(test)]
mod tests {
    use super::{task_of, with_checkbox};

    #[test]
    fn flips_only_task_lines() {
        assert_eq!(with_checkbox("- [ ] milk", true).unwrap(), "- [x] milk");
        assert_eq!(with_checkbox("  * [X] done", false).unwrap(), "  * [ ] done");
        assert_eq!(with_checkbox("> - [ ] quoted", true).unwrap(), "> - [x] quoted");
        assert!(with_checkbox("- plain", true).is_none());
        assert!(with_checkbox("", true).is_none());
        assert!(with_checkbox("- [ab] x", true).is_none());
    }

    #[test]
    fn reads_state_and_text_of_task_lines() {
        assert_eq!(task_of("- [ ] milk"), Some((false, "milk")));
        assert_eq!(task_of("  * [X]  done "), Some((true, "done")));
        assert_eq!(task_of("- [x]"), Some((true, "")));
        assert_eq!(task_of("- plain"), None);
    }
}
