use super::pieces::{Piece, char_after, char_before};
use crate::mark::Mark;

struct Delimiter {
    piece: usize,
    offset: usize,
    can_open: bool,
    can_close: bool,
}

pub fn resolve(pieces: Vec<Piece>) -> Vec<Piece> {
    let matched = matched_delimiters(&pieces);
    if matched.is_empty() {
        return pieces;
    }
    let mut result = Vec::with_capacity(pieces.len() + matched.len());
    let mut inside = false;
    let mut next = matched.iter().peekable();
    for (index, piece) in pieces.iter().enumerate() {
        let mut start = 0;
        while let Some(&&(_, offset)) = next.peek().filter(|(at, _)| *at == index) {
            push_part(&mut result, piece, start, offset, inside);
            inside = !inside;
            start = offset + 2;
            next.next();
        }
        push_part(&mut result, piece, start, piece.text.len(), inside);
    }
    result
}

fn push_part(result: &mut Vec<Piece>, piece: &Piece, start: usize, end: usize, inside: bool) {
    if start == end && start != 0 {
        return;
    }
    let mut part = piece.with_text(&piece.text[start..end]);
    if inside {
        part.marks.push(Mark::Highlight { color: None });
    }
    result.push(part);
}

fn matched_delimiters(pieces: &[Piece]) -> Vec<(usize, usize)> {
    let mut matched = Vec::new();
    let mut open: Option<(usize, usize)> = None;
    for delimiter in find_delimiters(pieces) {
        match open {
            Some(opener) if delimiter.can_close => {
                matched.push(opener);
                matched.push((delimiter.piece, delimiter.offset));
                open = None;
            }
            _ if delimiter.can_open => open = Some((delimiter.piece, delimiter.offset)),
            _ => {}
        }
    }
    matched
}

fn find_delimiters(pieces: &[Piece]) -> Vec<Delimiter> {
    let mut found = Vec::new();
    for (index, piece) in pieces.iter().enumerate().filter(|(_, piece)| piece.is_literal_text()) {
        let bytes = piece.text.as_bytes();
        let mut offset = 0;
        while offset + 1 < bytes.len() {
            if bytes[offset] != b'=' {
                offset += 1;
                continue;
            }
            let run_end = bytes[offset..].iter().position(|byte| *byte != b'=').map_or(bytes.len(), |length| offset + length);
            let before = char_before(pieces, index, offset);
            let after = char_after(pieces, index, run_end);
            if run_end - offset == 2 {
                let can_open = after.is_some_and(|next| !next.is_whitespace());
                let can_close = before.is_some_and(|previous| !previous.is_whitespace());
                found.push(Delimiter { piece: index, offset, can_open, can_close });
            }
            offset = run_end;
        }
    }
    found
}
