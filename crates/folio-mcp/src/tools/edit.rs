use super::target::Target;
use super::{Context, args};
use serde_json::Value;

struct Replacement {
    find: String,
    replace: String,
    replace_all: bool,
    occurrence: Option<usize>,
}

fn one_edit(value: &Value) -> Result<Replacement, String> {
    let occurrence = match args::optional_integer(value, "occurrence")? {
        Some(number) if number < 1 => return Err("occurrence starts at 1".to_string()),
        other => other.map(|number| number as usize),
    };
    Ok(Replacement {
        find: args::text(value, "find")?.to_string(),
        replace: args::text(value, "replace")?.to_string(),
        replace_all: args::optional_bool(value, "replace_all")?.unwrap_or(false),
        occurrence,
    })
}

fn edits_of(arguments: &Value) -> Result<Vec<Replacement>, String> {
    match &arguments["edits"] {
        Value::Null => Ok(vec![one_edit(arguments)?]),
        Value::Array(list) if !list.is_empty() => list.iter().map(one_edit).collect(),
        _ => Err("edits must be a non-empty list of {find, replace}".to_string()),
    }
}

fn apply(text: &str, edit: &Replacement, what: &str) -> Result<String, String> {
    if edit.find.is_empty() {
        return Err("find is empty; copy the exact text to change from read_page".to_string());
    }
    let count = text.matches(edit.find.as_str()).count();
    if count == 0 {
        return Err(format!(
            "find \"{}\" matched 0 times in {what}. Read it again and copy the text exactly (without the line numbers).",
            edit.find
        ));
    }
    if edit.replace_all {
        return Ok(text.replace(edit.find.as_str(), &edit.replace));
    }
    let wanted = match edit.occurrence {
        Some(number) if number > count => return Err(format!("find \"{}\" matched {count} times, so occurrence {number} does not exist", edit.find)),
        Some(number) => number,
        None if count > 1 => {
            return Err(format!(
                "find \"{}\" matched {count} times in {what}. Add more surrounding text, or pass occurrence or replace_all.",
                edit.find
            ));
        }
        None => 1,
    };
    let (start, _) = text.match_indices(edit.find.as_str()).nth(wanted - 1).unwrap_or((0, ""));
    Ok(format!("{}{}{}", &text[..start], edit.replace, &text[start + edit.find.len()..]))
}

pub fn edit_page(context: &Context, arguments: &Value) -> Result<String, String> {
    let edits = edits_of(arguments)?;
    let target = Target::load(context, arguments)?;
    let total = target.line_count().max(1);
    target.check_revision(arguments, 1, total)?;
    let mut text = target.text.clone();
    for (index, edit) in edits.iter().enumerate() {
        text = apply(&text, edit, &target.label()).map_err(|message| {
            if edits.len() > 1 { format!("edit {} of {}: {message} Nothing was changed.", index + 1, edits.len()) } else { message }
        })?;
    }
    let summary = target.write_text(context, &text, "edit_page")?;
    Ok(format!("Edited {}.\n{summary}", target.label()))
}

#[cfg(test)]
mod tests {
    use super::{Replacement, apply};

    fn edit(find: &str, replace: &str, replace_all: bool, occurrence: Option<usize>) -> Replacement {
        Replacement { find: find.into(), replace: replace.into(), replace_all, occurrence }
    }

    #[test]
    fn replaces_once_nth_or_all() {
        assert_eq!(apply("a b a", &edit("b", "c", false, None), "p").unwrap(), "a c a");
        assert!(apply("a b a", &edit("a", "c", false, None), "p").unwrap_err().contains("2 times"));
        assert_eq!(apply("a b a", &edit("a", "c", false, Some(2)), "p").unwrap(), "a b c");
        assert_eq!(apply("a b a", &edit("a", "c", true, None), "p").unwrap(), "c b c");
        assert!(apply("a", &edit("a", "c", false, Some(3)), "p").is_err());
        assert!(apply("a", &edit("z", "c", false, None), "p").unwrap_err().contains("0 times"));
    }
}
