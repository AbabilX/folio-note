use super::inline::InlineCollector;
use super::{lists, special_blocks, tables, toggles};
use crate::AttachmentInfo;
use crate::node;
use pulldown_cmark::Alignment;
use serde_json::{Value, json};

const MAX_CONTAINER_DEPTH: usize = 32;

pub enum Frame {
    Doc(Vec<Value>),
    Quote(Vec<Value>),
    List(lists::ListFrame),
    Item(lists::ItemFrame),
    Table(tables::TableFrame),
    Toggle(toggles::ToggleFrame),
    Transparent,
}

pub enum TextBlock {
    Paragraph { automatic: bool },
    Heading(u8),
    Cell,
}

pub struct Builder<'a> {
    pub frames: Vec<Frame>,
    pub text_block: Option<(TextBlock, InlineCollector)>,
    pub code_block: Option<(Option<String>, String)>,
    pub html_block: Option<String>,
    pub find_attachment: &'a dyn Fn(&str) -> Option<AttachmentInfo>,
}

impl<'a> Builder<'a> {
    pub fn new(find_attachment: &'a dyn Fn(&str) -> Option<AttachmentInfo>) -> Builder<'a> {
        Builder { frames: vec![Frame::Doc(Vec::new())], text_block: None, code_block: None, html_block: None, find_attachment }
    }

    pub fn can_nest(&self) -> bool {
        let open = self.frames.iter().filter(|frame| !matches!(frame, Frame::Transparent | Frame::Doc(_))).count();
        open + 2 <= MAX_CONTAINER_DEPTH && !matches!(self.frames.last(), Some(Frame::Transparent))
    }

    pub fn append_block(&mut self, block: Value) {
        for frame in self.frames.iter_mut().rev() {
            match frame {
                Frame::Transparent | Frame::Table(_) => continue,
                Frame::Doc(blocks) | Frame::Quote(blocks) => return blocks.push(block),
                Frame::Item(item) => return item.blocks.push(block),
                Frame::Toggle(toggle) => return toggle.blocks.push(block),
                Frame::List(list) => return list.items.push(lists::ItemFrame { checked: None, blocks: vec![block] }),
            }
        }
    }

    pub fn inline(&mut self) -> &mut InlineCollector {
        if self.text_block.is_none() {
            self.text_block = Some((TextBlock::Paragraph { automatic: true }, InlineCollector::default()));
        }
        &mut self.text_block.as_mut().unwrap().1
    }

    pub fn start_text_block(&mut self, kind: TextBlock) {
        self.flush_automatic_paragraph();
        self.text_block = Some((kind, InlineCollector::default()));
    }

    pub fn flush_automatic_paragraph(&mut self) {
        if matches!(self.text_block, Some((TextBlock::Paragraph { automatic: true }, _))) {
            self.finish_text_block();
        }
    }

    pub fn finish_text_block(&mut self) {
        let Some((kind, collector)) = self.text_block.take() else { return };
        match kind {
            TextBlock::Paragraph { automatic: false } if collector.single_display_math().is_some() => {
                let latex = collector.single_display_math().unwrap_or_default();
                self.append_block(node::block_with_attrs("mathBlock", json!({"latex": latex}), vec![]));
            }
            TextBlock::Paragraph { .. } => {
                let paragraph = special_blocks::paragraph(collector.finish(), self.find_attachment);
                self.append_block(paragraph);
            }
            TextBlock::Heading(level) => self.append_block(node::block_with_attrs("heading", json!({"level": level}), collector.finish())),
            TextBlock::Cell => {
                if let Some(Frame::Table(table)) = self.frames.last_mut() {
                    table.add_cell(node::block("paragraph", collector.finish()));
                }
            }
        }
    }

    pub fn start_table(&mut self, alignments: Vec<Alignment>) {
        self.flush_automatic_paragraph();
        self.frames.push(Frame::Table(tables::TableFrame::new(alignments)));
    }

    pub fn finish_code_block(&mut self) {
        let Some((language, mut code)) = self.code_block.take() else { return };
        if code.ends_with('\n') {
            code.pop();
        }
        let content = if code.is_empty() { vec![] } else { vec![node::text(&code, &[])] };
        self.append_block(node::block_with_attrs("codeBlock", json!({"language": language}), content));
    }

    pub fn finish_html_block(&mut self) {
        let Some(html) = self.html_block.take() else { return };
        if self.open_or_close_toggle(&html) {
            return;
        }
        let html = html.trim_end_matches(['\n', '\r']);
        let content = if html.is_empty() { vec![] } else { vec![node::text(html, &[])] };
        self.append_block(node::block("paragraph", content));
    }

    fn open_or_close_toggle(&mut self, html: &str) -> bool {
        if let Some(summary) = toggles::opening_summary(html).filter(|_| self.can_nest()) {
            self.frames.push(Frame::Toggle(toggles::ToggleFrame { summary, blocks: Vec::new() }));
            return true;
        }
        if toggles::is_closing(html) && matches!(self.frames.last(), Some(Frame::Toggle(_))) {
            super::events::close_frame(self);
            return true;
        }
        false
    }

    pub fn close_open_toggles(&mut self) {
        while matches!(self.frames.last(), Some(Frame::Toggle(_))) {
            super::events::close_frame(self);
        }
    }

    pub fn finish_blocks(mut self) -> Vec<Value> {
        self.flush_automatic_paragraph();
        while self.frames.len() > 1 {
            super::events::close_frame(&mut self);
        }
        let Some(Frame::Doc(blocks)) = self.frames.pop() else { unreachable!() };
        blocks
    }
}
