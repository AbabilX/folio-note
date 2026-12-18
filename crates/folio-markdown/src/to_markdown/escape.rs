const ALWAYS_ESCAPED: &str = "\\*_[]`~<|$";
const ESCAPED_AT_LINE_START: &str = "#>+-=";

pub struct Escaper {
    pub single_line: bool,
    pub at_line_start: bool,
}

impl Escaper {
    pub fn escape(&mut self, text: &str, out: &mut String) {
        let characters: Vec<char> = text.chars().collect();
        let mut list_number_end: Option<usize> = None;
        for (index, &character) in characters.iter().enumerate() {
            let line_start = self.at_line_start;
            self.at_line_start = false;
            if character == '\n' {
                self.write_line_end(out);
                continue;
            }
            if line_start && (character == ' ' || character == '\t') {
                out.push_str(if character == ' ' { "&#32;" } else { "&#9;" });
                continue;
            }
            if line_start && character.is_ascii_digit() {
                list_number_end = list_number_delimiter(&characters, index);
            }
            if needs_escape(&characters, index, line_start) || list_number_end == Some(index) {
                out.push('\\');
            }
            out.push(character);
        }
    }

    fn write_line_end(&mut self, out: &mut String) {
        if self.single_line {
            out.push(' ');
            return;
        }
        if out.ends_with([' ', '\t']) {
            let entity = if out.pop() == Some(' ') { "&#32;" } else { "&#9;" };
            out.push_str(entity);
        }
        out.push('\n');
        self.at_line_start = true;
    }
}

fn needs_escape(characters: &[char], index: usize, line_start: bool) -> bool {
    let character = characters[index];
    let previous = index.checked_sub(1).map(|before| characters[before]);
    let next = characters.get(index + 1).copied();
    match character {
        _ if ALWAYS_ESCAPED.contains(character) => true,
        _ if line_start && ESCAPED_AT_LINE_START.contains(character) => true,
        '&' => next.is_some_and(|after| after.is_ascii_alphanumeric() || after == '#'),
        '=' => previous.is_none_or(|before| before == '=') || next.is_none_or(|after| after == '='),
        ':' if line_start => starts_with(&characters[index + 1..], "::"),
        ':' => ends_with(&characters[..index], "http") && starts_with(&characters[index + 1..], "//"),
        '.' => ends_with(&characters[..index], "www"),
        '#' => characters[index..].iter().all(|rest| *rest == '#') && previous.is_none_or(|before| before == ' '),
        _ => false,
    }
}

fn ends_with(characters: &[char], word: &str) -> bool {
    let word: Vec<char> = word.chars().collect();
    characters.ends_with(&word) || (characters.ends_with(&['s']) && characters[..characters.len() - 1].ends_with(&word))
}

fn starts_with(characters: &[char], word: &str) -> bool {
    let word: Vec<char> = word.chars().collect();
    characters.starts_with(&word)
}

fn list_number_delimiter(characters: &[char], start: usize) -> Option<usize> {
    let end = characters[start..].iter().position(|character| !character.is_ascii_digit())? + start;
    matches!(characters[end], '.' | ')').then_some(end)
}

pub fn code_span(text: &str, in_table: bool) -> String {
    let mut text = text.replace(['\n', '\r'], " ");
    if in_table {
        text = text.replace('|', "\\|");
    }
    let fence = "`".repeat(longest_run(&text, '`') + 1);
    let needs_padding = text.starts_with('`') || text.ends_with('`') || (text.starts_with(' ') && text.ends_with(' ') && !text.trim().is_empty());
    if needs_padding {
        format!("{fence} {text} {fence}")
    } else {
        format!("{fence}{text}{fence}")
    }
}

pub fn longest_run(text: &str, wanted: char) -> usize {
    let mut longest = 0;
    let mut current = 0;
    for character in text.chars() {
        current = if character == wanted { current + 1 } else { 0 };
        longest = longest.max(current);
    }
    longest
}

pub fn link_destination(href: &str) -> String {
    let href: String = href.chars().map(|character| if character.is_control() { ' ' } else { character }).collect();
    if href.is_empty() || href.contains(' ') {
        return format!("<{}>", backslash_escape(&href, "\\<>"));
    }
    let escaped = backslash_escape(&href, "\\()");
    if escaped.starts_with('<') { format!("\\{escaped}") } else { escaped }
}

fn backslash_escape(text: &str, special: &str) -> String {
    let mut out = String::with_capacity(text.len());
    for character in text.chars() {
        if special.contains(character) {
            out.push('\\');
        }
        out.push(character);
    }
    out
}

pub fn link_title(title: &str) -> String {
    format!(" \"{}\"", title.replace('\\', "\\\\").replace('"', "\\\""))
}
