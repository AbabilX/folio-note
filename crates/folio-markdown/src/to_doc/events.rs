use super::builder::{Builder, Frame, TextBlock};
use super::{lists, special_blocks, toggles};
use crate::mark::Mark;
use pulldown_cmark::{CodeBlockKind, Event, LinkType, Tag, TagEnd};

pub fn handle(builder: &mut Builder, event: Event, source_slice: &str, after_backslash: bool) {
    match event {
        Event::Start(tag) => start(builder, tag),
        Event::End(tag) => end(builder, tag),
        Event::Text(text) => {
            if let Some((_, code)) = &mut builder.code_block {
                code.push_str(&text);
            } else if builder.html_block.is_none() || !text.trim().is_empty() {
                push_source_text(builder, &text, source_slice, after_backslash);
            }
        }
        Event::Code(code) => builder.inline().push_code(&code),
        Event::Html(html) => match &mut builder.html_block {
            Some(block) => block.push_str(&html),
            None => builder.inline().push_text(&html, false),
        },
        Event::InlineHtml(html) => builder.inline().push_html(&html),
        Event::SoftBreak => builder.inline().push_soft_break(),
        Event::HardBreak => builder.inline().push_hard_break(),
        Event::Rule => {
            builder.flush_automatic_paragraph();
            builder.append_block(crate::node::block("horizontalRule", vec![]));
        }
        Event::TaskListMarker(checked) => {
            if let Some(Frame::Item(item)) = builder.frames.last_mut() {
                item.checked = Some(checked);
            }
        }
        Event::InlineMath(latex) => builder.inline().push_math(&latex, false),
        Event::DisplayMath(latex) => builder.inline().push_math(&latex, true),
        Event::FootnoteReference(text) => builder.inline().push_text(&text, false),
    }
}

fn push_source_text(builder: &mut Builder, text: &str, source_slice: &str, after_backslash: bool) {
    let literal = source_slice == text;
    let escaped_length = if after_backslash && literal { text.chars().next().map_or(0, char::len_utf8) } else { 0 };
    let (escaped, rest) = text.split_at(escaped_length);
    builder.inline().push_text(escaped, false);
    builder.inline().push_text(rest, literal);
}

fn start(builder: &mut Builder, tag: Tag) {
    match tag {
        Tag::Paragraph => builder.start_text_block(TextBlock::Paragraph { automatic: false }),
        Tag::Heading { level, .. } => builder.start_text_block(TextBlock::Heading(level as u8)),
        Tag::TableCell => builder.text_block = Some((TextBlock::Cell, Default::default())),
        Tag::BlockQuote(_) => push_container(builder, Frame::Quote(Vec::new())),
        Tag::List(start) => push_container(builder, Frame::List(lists::ListFrame { start, items: Vec::new() })),
        Tag::Item => {
            builder.flush_automatic_paragraph();
            let frame = match builder.frames.last() {
                Some(Frame::List(_)) => Frame::Item(lists::ItemFrame { checked: None, blocks: Vec::new() }),
                _ => Frame::Transparent,
            };
            builder.frames.push(frame);
        }
        Tag::CodeBlock(kind) => {
            builder.flush_automatic_paragraph();
            builder.code_block = Some((code_language(kind), String::new()));
        }
        Tag::HtmlBlock => {
            builder.flush_automatic_paragraph();
            builder.html_block = Some(String::new());
        }
        Tag::Table(alignments) => builder.start_table(alignments),
        Tag::TableHead => set_table_head(builder, true),
        Tag::Emphasis => builder.inline().open_mark(Mark::Italic),
        Tag::Strong => builder.inline().open_mark(Mark::Bold),
        Tag::Strikethrough => builder.inline().open_mark(Mark::Strike),
        Tag::Link { link_type, dest_url, title, .. } => {
            let href = if link_type == LinkType::Email { format!("mailto:{dest_url}") } else { dest_url.to_string() };
            let title = (!title.is_empty()).then(|| title.to_string());
            builder.inline().open_mark(Mark::Link { href, title });
        }
        Tag::Image { dest_url, .. } => builder.inline().open_image(&dest_url),
        _ => {}
    }
}

fn end(builder: &mut Builder, tag: TagEnd) {
    match tag {
        TagEnd::Paragraph | TagEnd::Heading(_) | TagEnd::TableCell => builder.finish_text_block(),
        TagEnd::BlockQuote(_) | TagEnd::List(_) | TagEnd::Item | TagEnd::Table => {
            builder.flush_automatic_paragraph();
            builder.close_open_toggles();
            close_frame(builder);
        }
        TagEnd::TableHead | TagEnd::TableRow => {
            if let Some(Frame::Table(table)) = builder.frames.last_mut() {
                table.finish_row();
            }
            set_table_head(builder, false);
        }
        TagEnd::CodeBlock => builder.finish_code_block(),
        TagEnd::HtmlBlock => builder.finish_html_block(),
        TagEnd::Emphasis | TagEnd::Strong | TagEnd::Strikethrough | TagEnd::Link => builder.inline().close_mark(),
        TagEnd::Image => builder.inline().close_image(),
        _ => {}
    }
}

pub fn close_frame(builder: &mut Builder) {
    builder.finish_text_block();
    match builder.frames.pop() {
        Some(Frame::Quote(children)) => special_blocks::quote(children).into_iter().for_each(|block| builder.append_block(block)),
        Some(Frame::List(list)) => builder.append_block(lists::list_node(list)),
        Some(Frame::Item(item)) => match builder.frames.last_mut() {
            Some(Frame::List(list)) => list.items.push(item),
            _ => item.blocks.into_iter().for_each(|block| builder.append_block(block)),
        },
        Some(Frame::Table(table)) => builder.append_block(table.into_node()),
        Some(Frame::Toggle(toggle)) => builder.append_block(toggles::toggle_node(toggle)),
        Some(Frame::Doc(blocks)) => builder.frames.push(Frame::Doc(blocks)),
        Some(Frame::Transparent) | None => {}
    }
}

fn push_container(builder: &mut Builder, frame: Frame) {
    builder.flush_automatic_paragraph();
    let frame = if builder.can_nest() { frame } else { Frame::Transparent };
    builder.frames.push(frame);
}

fn set_table_head(builder: &mut Builder, in_head: bool) {
    if let Some(Frame::Table(table)) = builder.frames.last_mut() {
        table.in_head = in_head;
    }
}

fn code_language(kind: CodeBlockKind) -> Option<String> {
    match kind {
        CodeBlockKind::Fenced(info) => info.split_whitespace().next().map(String::from),
        CodeBlockKind::Indented => None,
    }
}
