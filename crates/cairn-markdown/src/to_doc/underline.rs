use super::pieces::{Piece, PieceKind};
use crate::mark::Mark;

pub fn resolve(pieces: Vec<Piece>) -> Vec<Piece> {
    let mut open_positions: Vec<usize> = Vec::new();
    let mut pairs: Vec<(usize, usize)> = Vec::new();
    for (index, piece) in pieces.iter().enumerate() {
        match piece.kind {
            PieceKind::UnderlineOpen => open_positions.push(index),
            PieceKind::UnderlineClose => {
                if let Some(open) = open_positions.pop() {
                    pairs.push((open, index));
                }
            }
            _ => {}
        }
    }
    let mut depth_change = vec![0i32; pieces.len() + 1];
    let mut matched = vec![false; pieces.len()];
    for (open, close) in pairs {
        depth_change[open] += 1;
        depth_change[close] -= 1;
        matched[open] = true;
        matched[close] = true;
    }
    let mut depth = 0;
    let mut result = Vec::with_capacity(pieces.len());
    for (index, mut piece) in pieces.into_iter().enumerate() {
        depth += depth_change[index];
        if matched[index] {
            continue;
        }
        if matches!(piece.kind, PieceKind::UnderlineOpen | PieceKind::UnderlineClose) {
            piece.kind = PieceKind::Text;
        }
        if depth > 0 {
            piece.marks.push(Mark::Underline);
        }
        result.push(piece);
    }
    result
}
