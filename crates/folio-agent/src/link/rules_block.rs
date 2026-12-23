const START: &str = "<!-- folio-note:start -->";
const END: &str = "<!-- folio-note:end -->";

const BLOCK_LINES: [&str; 9] = [
    "## Folio Note (notes app on this computer)",
    "The `folio` MCP server gives you the user's Folio Note notebook.",
    "- When you start working in a project for the first time, ask once: \"Keep notes for this project in Folio Note?\" Remember the answer for this project (e.g. in the project's own memory/instructions if you have one); don't ask again.",
    "- If yes: keep one Folio page (or folder) named after the project. As you work, add the things worth remembering: decisions and why, open TODOs, how a bug was fixed, setup/commands that worked, summaries at the end of a task. Write at meaningful moments, not after every small step.",
    "- Change only the lines you need (read_page with a line range, then edit_lines / insert_lines); never rewrite a whole page.",
    "- When you finish something the user should see (a report, plan, table, diagram, summary), call the folio `show_preview` tool so Folio Note pops it up in a window; the user decides whether to save it.",
    "- After writing, tell the user in one short line, e.g. \"\u{1F4DD} Saved to Folio: MyProject \u{203A} Decisions\".",
    "- If no: don't write to Folio for that project unless the user asks.",
    "- Never put secrets (passwords, API keys, tokens, .env values) or private personal data into notes.",
];

fn line_ending(text: &str) -> &'static str {
    if text.contains("\r\n") { "\r\n" } else { "\n" }
}

fn block(newline: &str) -> String {
    format!("{START}{newline}{}{newline}{END}{newline}", BLOCK_LINES.join(newline))
}

fn block_range(text: &str) -> Option<(usize, usize)> {
    let start = text.find(START)?;
    let end_marker = start + text[start..].find(END)?;
    let mut end = end_marker + END.len();
    if text[end..].starts_with("\r\n") {
        end += 2;
    } else if text[end..].starts_with('\n') {
        end += 1;
    }
    Some((start, end))
}

pub fn has_folio_block(text: &str) -> bool {
    text.contains(START)
}

pub fn with_folio_block(text: &str) -> String {
    let newline = line_ending(text);
    if let Some((start, end)) = block_range(text) {
        return format!("{}{}{}", &text[..start], block(newline), &text[end..]);
    }
    let separator = match text {
        "" => "".to_string(),
        _ if text.ends_with(newline) => newline.to_string(),
        _ => format!("{newline}{newline}"),
    };
    format!("{text}{separator}{}", block(newline))
}

pub fn without_folio_block(text: &str) -> String {
    let Some((start, end)) = block_range(text) else { return text.to_string() };
    let newline = line_ending(text);
    let blank_line_before = text[..start].ends_with(&newline.repeat(2));
    let before = match (blank_line_before, end == text.len()) {
        (true, true) => &text[..start - newline.len()],
        _ => &text[..start],
    };
    let after = match blank_line_before || start == 0 {
        true => text[end..].strip_prefix(newline).unwrap_or(&text[end..]),
        false => &text[end..],
    };
    format!("{before}{after}")
}
