use super::pieces::{Piece, PieceKind, into_nodes, merge_literal_text};
use super::{autolink, highlight, html_marks};
use crate::mark::Mark;
use serde_json::Value;

struct Image {
    url: String,
    alt: String,
    depth: usize,
}

#[derive(Default)]
pub struct InlineCollector {
    pieces: Vec<Piece>,
    active_marks: Vec<Mark>,
    image: Option<Image>,
}

impl InlineCollector {
    pub fn push_text(&mut self, text: &str, literal: bool) {
        if let Some(image) = &mut self.image {
            image.alt.push_str(text);
            return;
        }
        self.pieces.push(Piece::new(PieceKind::Text, text, &self.active_marks, literal));
    }

    pub fn push_code(&mut self, text: &str) {
        if let Some(image) = &mut self.image {
            image.alt.push_str(text);
            return;
        }
        self.pieces.push(Piece::new(PieceKind::Code, text, &self.active_marks, false));
    }

    pub fn push_math(&mut self, latex: &str, display: bool) {
        if let Some(image) = &mut self.image {
            image.alt.push_str(latex);
            return;
        }
        let latex = if display { latex.trim() } else { latex };
        self.pieces.push(Piece::new(PieceKind::Math { display }, latex, &[], false));
    }

    pub fn single_display_math(&self) -> Option<&str> {
        match self.pieces.as_slice() {
            [piece] if piece.kind == (PieceKind::Math { display: true }) => Some(&piece.text),
            _ => None,
        }
    }

    pub fn push_html(&mut self, html: &str) {
        let Some(kind) = html_marks::tag_piece(html) else {
            return self.push_text(html, false);
        };
        if self.image.is_none() {
            self.pieces.push(Piece::new(kind, html, &self.active_marks, false));
        }
    }

    pub fn push_soft_break(&mut self) {
        self.push_text("\n", false);
    }

    pub fn push_hard_break(&mut self) {
        if self.image.is_some() {
            return self.push_text(" ", false);
        }
        self.pieces.push(Piece::new(PieceKind::Break, "", &self.active_marks, false));
    }

    pub fn open_mark(&mut self, mark: Mark) {
        self.active_marks.push(mark);
    }

    pub fn close_mark(&mut self) {
        self.active_marks.pop();
    }

    pub fn open_image(&mut self, url: &str) {
        match &mut self.image {
            Some(image) => image.depth += 1,
            None => self.image = Some(Image { url: url.to_string(), alt: String::new(), depth: 1 }),
        }
    }

    pub fn close_image(&mut self) {
        let Some(image) = &mut self.image else { return };
        image.depth -= 1;
        if image.depth > 0 {
            return;
        }
        let image = self.image.take().unwrap();
        let text = if image.alt.trim().is_empty() { image.url.clone() } else { image.alt };
        let mut marks = self.active_marks.clone();
        if !marks.iter().any(|mark| matches!(mark, Mark::Link { .. })) && !image.url.is_empty() {
            marks.push(Mark::Link { href: image.url, title: None });
        }
        self.pieces.push(Piece::new(PieceKind::Text, &text, &marks, false));
    }

    pub fn finish(self) -> Vec<Value> {
        let pieces = html_marks::resolve(self.pieces);
        let pieces = merge_literal_text(pieces);
        let pieces = highlight::resolve(pieces);
        let pieces = autolink::resolve(pieces);
        into_nodes(pieces)
    }
}
