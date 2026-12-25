use super::super::columns::next_fence;
use pulldown_cmark::{CodeBlockKind, Event, Options, Parser, Tag};
use std::ops::Range;

pub fn split_prefix(line: &str) -> (&str, &str) {
    let body = line.trim_start_matches([' ', '\t', '>']);
    line.split_at(line.len() - body.len())
}

pub fn quote_depth(line: &str) -> usize {
    split_prefix(line).0.matches('>').count()
}

pub fn is_blank(line: &str) -> bool {
    split_prefix(line).1.trim().is_empty()
}

pub fn protected(markdown: &str) -> Vec<bool> {
    let ranges = protected_ranges(markdown);
    let mut next_range = 0;
    let mut blocks = Blocks::default();
    let mut line_start = 0;
    let mut result = Vec::new();
    for line in markdown.split('\n') {
        let content = line_start + split_prefix(line).0.len();
        while ranges.get(next_range).is_some_and(|range| range.end <= content) {
            next_range += 1;
        }
        let in_range = ranges.get(next_range).is_some_and(|range| range.start <= content);
        result.push(if in_range && !blocks.is_open() { true } else { blocks.read(line) || in_range });
        line_start += line.len() + 1;
    }
    result
}

fn protected_ranges(markdown: &str) -> Vec<Range<usize>> {
    let options = Options::ENABLE_TABLES | Options::ENABLE_MATH;
    Parser::new_ext(markdown, options)
        .into_offset_iter()
        .filter_map(|(event, range)| match event {
            Event::Start(Tag::CodeBlock(CodeBlockKind::Indented)) => Some(range),
            Event::Code(_) | Event::InlineMath(_) | Event::DisplayMath(_) => Some(range.start + 1..range.end),
            _ => None,
        })
        .collect()
}

#[derive(Default)]
struct Blocks {
    fence: Option<(char, usize)>,
    fence_depth: usize,
    in_math: bool,
}

impl Blocks {
    fn is_open(&self) -> bool {
        self.fence.is_some() || self.in_math
    }

    fn read(&mut self, line: &str) -> bool {
        let depth = quote_depth(line);
        if depth < self.fence_depth {
            (self.fence, self.in_math) = (None, false);
        }
        let body = without_list_marker(split_prefix(line).1);
        let was_inside = self.is_open();
        if self.fence.is_none() && body.trim_end() == "$$" {
            self.in_math = !self.in_math;
        } else if !self.in_math && !is_inline_backticks(body) {
            self.fence = next_fence(body, self.fence);
        }
        let inside = self.is_open();
        self.fence_depth = match (was_inside, inside) {
            (false, true) => depth,
            (_, false) => 0,
            _ => self.fence_depth,
        };
        was_inside || inside
    }
}

fn is_inline_backticks(body: &str) -> bool {
    body.starts_with("```") && body.trim_start_matches('`').contains('`')
}

fn without_list_marker(body: &str) -> &str {
    let digits = body.len() - body.trim_start_matches(|character: char| character.is_ascii_digit()).len();
    let marker = if digits > 0 { body[digits..].strip_prefix(['.', ')']) } else { body.strip_prefix(['-', '*', '+']) };
    marker.and_then(|rest| rest.strip_prefix(' ')).map_or(body, str::trim_start)
}
