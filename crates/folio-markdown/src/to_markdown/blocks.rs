use super::escape::{Escaper, link_destination, link_title, longest_run};
use super::inline::{Context, render_inline};
use super::{layout_blocks, lists, tables};
use crate::callout_marker;
use crate::image_layout;
use crate::node;
use serde_json::Value;

pub fn rendered_pieces(nodes: &[Value]) -> Vec<(usize, String)> {
    let mut pieces = Vec::new();
    let mut previous: Option<&Value> = None;
    let mut alternate = false;
    for (index, block) in nodes.iter().enumerate() {
        let family = lists::family(block);
        alternate = family.is_some() && previous.and_then(lists::family) == family && !alternate;
        let rendered = render_block(block, alternate);
        if rendered.is_empty() {
            continue;
        }
        pieces.push((index, rendered));
        previous = Some(block);
    }
    pieces
}

pub fn render_blocks(nodes: &[Value], tight_lists: bool) -> String {
    let mut out = String::new();
    let mut previous: Option<&Value> = None;
    for (index, rendered) in rendered_pieces(nodes) {
        let block = &nodes[index];
        if let Some(before) = previous {
            out.push_str(if tight_lists && lists::can_follow_tightly(before, block) { "\n" } else { "\n\n" });
        }
        out.push_str(&rendered);
        previous = Some(block);
    }
    out
}

fn render_block(block: &Value, alternate: bool) -> String {
    match node::kind(block) {
        "paragraph" => paragraph(block),
        "heading" => heading(block),
        "blockquote" => prefix_lines(&render_blocks(node::children(block), false), "> ", "> ", ">"),
        "callout" => prefix_lines(&callout(block), "> ", "> ", ">"),
        "bulletList" | "orderedList" | "taskList" => lists::render_list(block, alternate),
        "codeBlock" => code_block(block),
        "horizontalRule" => "---".into(),
        "table" => tables::render_table(block),
        "attachment" => attachment_link(block, false),
        "details" => layout_blocks::toggle(block),
        "mathBlock" => layout_blocks::math_block(block),
        "columns" => layout_blocks::columns(block),
        "text" | "hardBreak" => render_inline(std::slice::from_ref(block), Context::Normal),
        _ => render_blocks(node::children(block), false),
    }
}

fn paragraph(block: &Value) -> String {
    let text = render_inline(node::children(block), Context::Normal);
    if text.is_empty() { "&nbsp;".into() } else { text }
}

fn heading(block: &Value) -> String {
    let level = block["attrs"]["level"].as_u64().unwrap_or(1).clamp(1, 6) as usize;
    let text = render_inline(node::children(block), Context::SingleLine);
    let hashes = "#".repeat(level);
    if text.is_empty() { hashes } else { format!("{hashes} {text}") }
}

fn callout(block: &Value) -> String {
    let text = render_inline(node::children(block), Context::Normal);
    let icon = callout_marker::icon_of(node::attr_str(block, "icon"));
    if text.is_empty() { icon.into() } else { format!("{icon} {text}") }
}

fn code_block(block: &Value) -> String {
    let code: String = node::children(block).iter().map(node::text_value).collect();
    let fence = "`".repeat(longest_run(&code, '`').max(2) + 1);
    let language = node::attr_str(block, "language").unwrap_or("");
    let language = if language.contains(|character: char| character.is_whitespace() || character == '`') { "" } else { language };
    if code.is_empty() {
        return format!("{fence}{language}\n{fence}");
    }
    format!("{fence}{language}\n{code}\n{fence}")
}

pub fn attachment_link(block: &Value, in_table_cell: bool) -> String {
    let name: String = node::attr_str(block, "name").unwrap_or("file").chars().filter(|character| !matches!(character, '[' | ']')).collect();
    let id = node::attr_str(block, "id").unwrap_or("");
    let mut escaped_name = String::new();
    Escaper { single_line: true, at_line_start: false }.escape(&name, &mut escaped_name);
    let destination = link_destination(&image_layout::write_href(block, id));
    let title = image_layout::block_caption(block).map(|caption| link_title(&caption)).unwrap_or_default();
    let title = if in_table_cell { title.replace('|', "\\|") } else { title };
    format!("[📎 {escaped_name}]({destination}{title})")
}

pub fn prefix_lines(text: &str, first: &str, rest: &str, blank: &str) -> String {
    let mut out = String::with_capacity(text.len() + 16);
    for (index, line) in text.split('\n').enumerate() {
        if index > 0 {
            out.push('\n');
        }
        if line.is_empty() {
            out.push_str(if index == 0 { first.trim_end() } else { blank });
        } else {
            out.push_str(if index == 0 { first } else { rest });
            out.push_str(line);
        }
    }
    out
}
