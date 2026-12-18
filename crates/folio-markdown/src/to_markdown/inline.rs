use super::escape::{Escaper, code_span};
use super::inline_items::{Item, collect_items, next_marks, run_length};
use super::marks::{closing, opening};
use crate::mark::Mark;
use serde_json::Value;

#[derive(Clone, Copy)]
pub enum Context {
    Normal,
    SingleLine,
    TableCell,
}

struct Writer {
    out: String,
    open_marks: Vec<Mark>,
    opened_with: Vec<String>,
    escaper: Escaper,
    context: Context,
}

pub fn render_inline(nodes: &[Value], context: Context) -> String {
    let single_line = !matches!(context, Context::Normal);
    let mut writer = Writer { out: String::new(), open_marks: Vec::new(), opened_with: Vec::new(), escaper: Escaper { single_line, at_line_start: true }, context };
    let items = collect_items(nodes);
    for index in 0..items.len() {
        match &items[index] {
            Item::Break => writer.write_break(),
            Item::Math(latex) => writer.write_math(latex),
            Item::Text { text, marks, code } => writer.write_text(&items, index, text, marks, *code),
        }
    }
    writer.close_until(0);
    protect_trailing_space(writer.out)
}

fn protect_trailing_space(mut out: String) -> String {
    match out.pop() {
        Some(' ') => out.push_str("&#32;"),
        Some('\t') => out.push_str("&#9;"),
        Some(other) => out.push(other),
        None => {}
    }
    out
}

impl Writer {
    fn write_break(&mut self) {
        if matches!(self.context, Context::Normal) {
            self.out.push_str("\\\n");
            self.escaper.at_line_start = true;
        } else {
            self.out.push(' ');
        }
    }

    fn write_math(&mut self, latex: &str) {
        if latex.is_empty() {
            return;
        }
        self.close_until(0);
        let latex = if matches!(self.context, Context::Normal) { latex.to_string() } else { latex.replace(['\n', '\r'], " ") };
        self.out.push('$');
        self.out.push_str(&latex);
        self.out.push('$');
        self.escaper.at_line_start = false;
    }

    fn write_text(&mut self, items: &[Item], index: usize, text: &str, marks: &[Mark], code: bool) {
        self.close_until(self.first_missing(marks));
        if text.trim().is_empty() && !code {
            self.close_until(self.first_missing(next_marks(items, index)));
            return self.escape(text);
        }
        let (leading, rest) = if code { ("", text) } else { text.split_at(text.len() - text.trim_start().len()) };
        self.escape(leading);
        self.open_marks_for(items, index, marks);
        let closes_after = self.first_missing(next_marks(items, index)) < self.open_marks.len();
        let (body, trailing) = if closes_after && !code { rest.split_at(rest.trim_end().len()) } else { (rest, "") };
        if code {
            self.out.push_str(&code_span(body, matches!(self.context, Context::TableCell)));
            self.escaper.at_line_start = false;
        } else {
            self.escape(body);
        }
        self.close_until(self.first_missing(next_marks(items, index)));
        self.escape(trailing);
    }

    fn open_marks_for(&mut self, items: &[Item], index: usize, marks: &[Mark]) {
        let mut opening_now: Vec<&Mark> = marks.iter().filter(|mark| !self.open_marks.contains(mark)).collect();
        opening_now.sort_by_key(|mark| (std::cmp::Reverse(run_length(items, index, mark)), mark.rank()));
        for mark in opening_now {
            let delimiter = opening(mark, self.out.chars().next_back());
            self.out.push_str(&delimiter);
            self.opened_with.push(delimiter);
            self.escaper.at_line_start = false;
            self.open_marks.push(mark.clone());
        }
    }

    fn first_missing(&self, wanted: &[Mark]) -> usize {
        self.open_marks.iter().position(|mark| !wanted.contains(mark)).unwrap_or(self.open_marks.len())
    }

    fn close_until(&mut self, keep: usize) {
        while self.open_marks.len() > keep {
            let mark = self.open_marks.pop().unwrap();
            let delimiter = self.opened_with.pop().unwrap_or_default();
            self.out.push_str(&closing(&mark, &delimiter));
        }
    }

    fn escape(&mut self, text: &str) {
        self.escaper.escape(text, &mut self.out);
    }
}
