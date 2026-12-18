use super::pieces::{Piece, char_before};
use crate::mark::Mark;

const PREFIXES: [&str; 3] = ["https://", "http://", "www."];

pub fn resolve(pieces: Vec<Piece>) -> Vec<Piece> {
    let mut result = Vec::with_capacity(pieces.len());
    for index in 0..pieces.len() {
        let piece = &pieces[index];
        let may_have_link = piece.text.contains("://") || piece.text.contains("www.");
        if !may_have_link || !piece.is_literal_text() || piece.marks.iter().any(|mark| matches!(mark, Mark::Link { .. })) {
            result.push(piece.clone());
            continue;
        }
        split_links(&pieces, index, &mut result);
    }
    result
}

fn split_links(pieces: &[Piece], index: usize, result: &mut Vec<Piece>) {
    let piece = &pieces[index];
    let text = piece.text.as_str();
    let mut written = 0;
    for (start, prefix) in candidates(text) {
        if start < written || !starts_word(char_before(pieces, index, start)) {
            continue;
        }
        let end = url_end(text, start);
        if end <= start + prefix.len() {
            continue;
        }
        let url = &text[start..end];
        let href = if prefix == "www." { format!("http://{url}") } else { url.to_string() };
        result.push(piece.with_text(&text[written..start]));
        let mut link = piece.with_text(url);
        link.marks.push(Mark::Link { href, title: None });
        result.push(link);
        written = end;
    }
    result.push(piece.with_text(&text[written..]));
}

fn candidates(text: &str) -> Vec<(usize, &'static str)> {
    let mut found: Vec<(usize, &'static str)> = PREFIXES
        .iter()
        .flat_map(|prefix| text.match_indices(prefix).map(|(position, _)| (position, *prefix)))
        .collect();
    found.sort_by_key(|(position, _)| *position);
    found
}

fn starts_word(previous: Option<char>) -> bool {
    previous.is_none_or(|character| character.is_whitespace() || "*_~(".contains(character))
}

fn url_end(text: &str, start: usize) -> usize {
    let rest = &text[start..];
    let mut end = start + rest.find(|character: char| character.is_whitespace() || character == '<').unwrap_or(rest.len());
    loop {
        let url = &text[start..end];
        let Some(last) = url.chars().next_back() else { return end };
        let unbalanced_paren = last == ')' && url.matches(')').count() > url.matches('(').count();
        if "?!.,:*_~'\"".contains(last) || unbalanced_paren {
            end -= last.len_utf8();
        } else {
            return end;
        }
    }
}
