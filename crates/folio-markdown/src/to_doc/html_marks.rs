use super::pieces::{Piece, PieceKind};
use crate::colors::is_color_name;
use crate::mark::Mark;

pub fn tag_piece(html: &str) -> Option<PieceKind> {
    let lower = html.to_ascii_lowercase();
    match lower.as_str() {
        "<u>" => return Some(PieceKind::TagOpen(Mark::Underline)),
        "</u>" => return Some(PieceKind::TagClose("u")),
        "</span>" if html == lower => return Some(PieceKind::TagClose("span")),
        "</mark>" if html == lower => return Some(PieceKind::TagClose("mark")),
        _ => {}
    }
    if let Some(color) = colored_tag(html, "<span data-color=\"") {
        return Some(PieceKind::TagOpen(Mark::TextColor { color }));
    }
    colored_tag(html, "<mark data-color=\"").map(|color| PieceKind::TagOpen(Mark::Highlight { color: Some(color) }))
}

fn colored_tag(html: &str, prefix: &str) -> Option<String> {
    let color = html.strip_prefix(prefix)?.strip_suffix("\">")?;
    is_color_name(color).then(|| color.to_string())
}

fn matched_pairs(pieces: &[Piece]) -> Vec<(usize, usize)> {
    let mut open: Vec<(usize, &str)> = Vec::new();
    let mut pairs = Vec::new();
    for (index, piece) in pieces.iter().enumerate() {
        match &piece.kind {
            PieceKind::TagOpen(mark) => open.push((index, mark.html_tag().unwrap_or(""))),
            PieceKind::TagClose(tag) => {
                if let Some(position) = open.iter().rposition(|(_, open_tag)| open_tag == tag) {
                    pairs.push((open.remove(position).0, index));
                }
            }
            _ => {}
        }
    }
    pairs
}

pub fn resolve(pieces: Vec<Piece>) -> Vec<Piece> {
    let pairs = matched_pairs(&pieces);
    let mut closes_at: Vec<Option<usize>> = vec![None; pieces.len()];
    let mut is_close = vec![false; pieces.len()];
    for (open, close) in pairs {
        closes_at[open] = Some(close);
        is_close[close] = true;
    }
    let mut active: Vec<(Mark, usize)> = Vec::new();
    let mut result = Vec::with_capacity(pieces.len());
    for (index, mut piece) in pieces.into_iter().enumerate() {
        active.retain(|(_, close)| *close != index);
        if let (Some(close), PieceKind::TagOpen(mark)) = (closes_at[index], &piece.kind) {
            active.push((mark.clone(), close));
            continue;
        }
        if is_close[index] {
            continue;
        }
        if matches!(piece.kind, PieceKind::TagOpen(_) | PieceKind::TagClose(_)) {
            piece.kind = PieceKind::Text;
        }
        if !matches!(piece.kind, PieceKind::Math { .. }) {
            piece.marks.extend(active.iter().map(|(mark, _)| mark.clone()));
        }
        result.push(piece);
    }
    result
}
