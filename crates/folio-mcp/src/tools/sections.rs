use super::numbered::{owned_lines, text_lines};
use super::place::place_line;
use super::target::Target;
use super::{Context, args, doc, revision};
use serde_json::Value;

pub struct Section {
    pub level: usize,
    pub heading: String,
    pub first_line: usize,
    pub last_line: usize,
    pub blocks: usize,
}

fn plural(count: usize, word: &str) -> String {
    if count == 1 { format!("1 {word}") } else { format!("{count} {word}s") }
}

pub fn sections(target: &Target) -> Result<(Vec<Section>, usize), String> {
    let super::target::Body::Page { content } = &target.body else {
        return Err("page_outline works on pages".to_string());
    };
    let parsed = doc::parse(content)?;
    let blocks = parsed["content"].as_array().cloned().unwrap_or_default();
    let spans = folio_markdown::block_lines(&parsed);
    let lines = text_lines(&target.text);
    let level_of = |position: usize| -> Option<usize> {
        let block = &blocks[spans[position].block];
        (block["type"] == "heading").then(|| block["attrs"]["level"].as_u64().unwrap_or(1) as usize)
    };
    let headings: Vec<usize> = (0..spans.len()).filter(|position| level_of(*position).is_some()).collect();
    let mut found = Vec::new();
    for &position in &headings {
        let level = level_of(position).unwrap_or(1);
        let next = headings.iter().copied().find(|other| *other > position && level_of(*other).unwrap_or(1) <= level);
        let last_line = next.map(|other| spans[other].first_line).unwrap_or(lines.len());
        let end_position = next.unwrap_or(spans.len());
        found.push(Section {
            level,
            heading: lines[spans[position].first_line].to_string(),
            first_line: spans[position].first_line + 1,
            last_line,
            blocks: end_position - position - 1,
        });
    }
    let before = headings.first().copied().unwrap_or(spans.len());
    Ok((found, before))
}

pub fn page_outline(context: &Context, arguments: &Value) -> Result<String, String> {
    let target = Target::page(context, args::id(arguments, "page_id")?)?;
    let (found, before) = sections(&target)?;
    let mut out = format!(
        "# {}\npage {} · {} lines · revision {} · {}{}\n",
        target.title,
        target.id,
        target.line_count(),
        revision::of(&target.text),
        plural(found.len(), "heading"),
        place_line(context, target.id)
    );
    if before > 0 {
        let end = found.first().map(|section| section.first_line - 1).unwrap_or(target.line_count());
        out.push_str(&format!("lines 1-{end}: (before the first heading, {})\n", plural(before, "block")));
    }
    for section in &found {
        out.push_str(&format!(
            "lines {}-{}: {}{} ({})\n",
            section.first_line,
            section.last_line,
            "  ".repeat(section.level - 1),
            section.heading,
            plural(section.blocks, "block")
        ));
    }
    Ok(out)
}

fn plain_heading(text: &str) -> String {
    text.trim().trim_start_matches('#').trim().to_lowercase()
}

pub fn replace_section(context: &Context, arguments: &Value) -> Result<String, String> {
    let target = Target::page(context, args::id(arguments, "page_id")?)?;
    let wanted = plain_heading(args::text(arguments, "heading")?);
    let markdown = args::text(arguments, "markdown")?;
    let (found, _) = sections(&target)?;
    let matches: Vec<&Section> = found.iter().filter(|section| plain_heading(&section.heading) == wanted).collect();
    let section = match matches.as_slice() {
        [one] => *one,
        [] => {
            let names: Vec<&str> = found.iter().map(|section| section.heading.as_str()).collect();
            return Err(format!("no heading \"{wanted}\" in {}. Headings: {}", target.label(), names.join(", ")));
        }
        many => {
            let places: Vec<String> = many.iter().map(|section| format!("line {}", section.first_line)).collect();
            return Err(format!("heading \"{wanted}\" appears {} times ({}); use edit_lines instead", many.len(), places.join(", ")));
        }
    };
    target.check_revision(arguments, section.first_line, section.last_line)?;
    let mut new_lines = vec![String::new()];
    new_lines.extend(owned_lines(markdown));
    if section.last_line < target.line_count() {
        new_lines.push(String::new());
    }
    let remove = section.last_line - section.first_line;
    target.replace_lines(context, section.first_line, remove, &new_lines, "replace_section")
}
