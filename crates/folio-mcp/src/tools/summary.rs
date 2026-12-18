use super::numbered::{numbered, text_lines};

const SHOWN_LINES: usize = 30;

pub struct Change {
    pub first: usize,
    pub old_count: usize,
    pub new_count: usize,
}

pub fn changed_lines(old: &[&str], new: &[&str]) -> Change {
    let prefix = old.iter().zip(new).take_while(|(a, b)| a == b).count();
    let room = old.len().min(new.len()) - prefix;
    let suffix = old.iter().rev().zip(new.iter().rev()).take(room).take_while(|(a, b)| a == b).count();
    Change { first: prefix, old_count: old.len() - prefix - suffix, new_count: new.len() - prefix - suffix }
}

fn span(first: usize, count: usize) -> String {
    if count == 0 {
        return format!("nothing at line {}", first + 1);
    }
    format!("lines {}-{}", first + 1, first + count)
}

pub fn describe(what: &str, tool: &str, old_text: &str, new_text: &str, revision: &str) -> String {
    let old = text_lines(old_text);
    let new = text_lines(new_text);
    let change = changed_lines(&old, &new);
    let mut out = format!(
        "{tool}: {what} {} became {}; now {} lines; revision {revision}\n",
        span(change.first, change.old_count),
        span(change.first, change.new_count),
        new.len()
    );
    let shown = change.new_count.min(SHOWN_LINES);
    out.push_str(&numbered(&new[change.first..change.first + shown], change.first + 1));
    if change.new_count > shown {
        out.push_str(&format!("… {} more changed lines\n", change.new_count - shown));
    }
    out
}

#[cfg(test)]
mod tests {
    use super::{changed_lines, describe};

    #[test]
    fn finds_the_changed_middle() {
        let change = changed_lines(&["a", "b", "c"], &["a", "x", "y", "c"]);
        assert_eq!((change.first, change.old_count, change.new_count), (1, 1, 2));
        let change = changed_lines(&["a", "a"], &["a", "a", "a"]);
        assert_eq!((change.first, change.old_count, change.new_count), (2, 0, 1));
    }

    #[test]
    fn describes_with_numbered_new_lines() {
        let text = describe("page 4 \"P\"", "edit_lines", "a\nb\n", "a\nB\n", "r1");
        assert_eq!(text, "edit_lines: page 4 \"P\" lines 2-2 became lines 2-2; now 2 lines; revision r1\n     2\tB\n");
    }
}
