use crate::mark::{Mark, sorted_marks};
use crate::node;
use serde_json::{Value, json};

#[derive(Clone, Debug, PartialEq)]
pub enum PieceKind {
    Text,
    Code,
    Break,
    Math { display: bool },
    TagOpen(Mark),
    TagClose(&'static str),
}

#[derive(Clone, Debug)]
pub struct Piece {
    pub kind: PieceKind,
    pub text: String,
    pub marks: Vec<Mark>,
    pub literal: bool,
}

impl Piece {
    pub fn new(kind: PieceKind, text: &str, marks: &[Mark], literal: bool) -> Piece {
        Piece { kind, text: text.to_string(), marks: marks.to_vec(), literal }
    }

    pub fn is_literal_text(&self) -> bool {
        self.kind == PieceKind::Text && self.literal
    }

    pub fn with_text(&self, text: &str) -> Piece {
        Piece { text: text.to_string(), ..self.clone() }
    }

    pub fn first_char(&self) -> Option<char> {
        match self.kind {
            PieceKind::Break => Some('\n'),
            PieceKind::Text | PieceKind::Code => self.text.chars().next(),
            _ => None,
        }
    }

    pub fn last_char(&self) -> Option<char> {
        match self.kind {
            PieceKind::Break => Some('\n'),
            PieceKind::Text | PieceKind::Code => self.text.chars().next_back(),
            _ => None,
        }
    }
}

pub fn char_before(pieces: &[Piece], index: usize, offset: usize) -> Option<char> {
    if let Some(found) = pieces[index].text[..offset].chars().next_back() {
        return Some(found);
    }
    pieces[..index].iter().rev().find_map(Piece::last_char)
}

pub fn char_after(pieces: &[Piece], index: usize, offset: usize) -> Option<char> {
    if let Some(found) = pieces[index].text[offset..].chars().next() {
        return Some(found);
    }
    pieces[index + 1..].iter().find_map(Piece::first_char)
}

pub fn merge_literal_text(pieces: Vec<Piece>) -> Vec<Piece> {
    let mut merged: Vec<Piece> = Vec::with_capacity(pieces.len());
    for piece in pieces {
        match merged.last_mut() {
            Some(last) if last.is_literal_text() && piece.is_literal_text() && last.marks == piece.marks => {
                last.text.push_str(&piece.text)
            }
            _ => merged.push(piece),
        }
    }
    merged
}

pub fn into_nodes(pieces: Vec<Piece>) -> Vec<Value> {
    let mut nodes: Vec<(String, Vec<Mark>)> = Vec::new();
    let mut result: Vec<Value> = Vec::new();
    for piece in pieces {
        let mut marks = piece.marks.clone();
        match piece.kind {
            PieceKind::Break => {
                flush(&mut nodes, &mut result);
                result.push(json!({"type": "hardBreak"}));
                continue;
            }
            PieceKind::Math { .. } => {
                flush(&mut nodes, &mut result);
                result.push(json!({"type": "mathInline", "attrs": {"latex": piece.text}}));
                continue;
            }
            PieceKind::Code => marks.push(Mark::Code),
            _ => {}
        }
        if piece.text.is_empty() {
            continue;
        }
        let marks = sorted_marks(&marks);
        match nodes.last_mut() {
            Some((text, last_marks)) if *last_marks == marks => text.push_str(&piece.text),
            _ => nodes.push((piece.text, marks)),
        }
    }
    flush(&mut nodes, &mut result);
    result
}

fn flush(nodes: &mut Vec<(String, Vec<Mark>)>, result: &mut Vec<Value>) {
    for (text, marks) in nodes.drain(..) {
        result.push(node::text(&text, &marks));
    }
}
