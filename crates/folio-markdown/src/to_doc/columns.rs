const LAYOUT_OPEN: &str = "::::columns";
const LAYOUT_CLOSE: &str = "::::";
const COLUMN_OPEN: &str = ":::column";
const COLUMN_CLOSE: &str = ":::";
const MIN_COLUMNS: usize = 2;
const MAX_COLUMNS: usize = 3;

pub enum Segment {
    Text(String),
    Columns(Vec<String>),
}

fn is_line(line: &str, wanted: &str) -> bool {
    line.strip_prefix(wanted).is_some_and(|rest| rest.trim_matches([' ', '\t', '\r']).is_empty())
}

fn fence_marker(line: &str) -> Option<(char, usize, &str)> {
    let indent = line.len() - line.trim_start_matches(' ').len();
    let rest = &line[indent..];
    let marker = rest.chars().next().filter(|character| *character == '`' || *character == '~')?;
    let length = rest.chars().take_while(|character| *character == marker).count();
    (indent <= 3 && length >= 3).then(|| (marker, length, &rest[length..]))
}

pub fn next_fence(line: &str, open: Option<(char, usize)>) -> Option<(char, usize)> {
    let Some((marker, length, after)) = fence_marker(line) else { return open };
    match open {
        None => Some((marker, length)),
        Some((open_marker, open_length)) if marker == open_marker && length >= open_length && after.trim().is_empty() => None,
        still_open => still_open,
    }
}

fn read_layout(lines: &[&str], start: usize, fence: &mut Option<(char, usize)>) -> Option<(Vec<String>, usize)> {
    let mut columns = Vec::new();
    let mut column_start: Option<usize> = None;
    for (index, line) in lines.iter().enumerate().skip(start + 1) {
        let before = *fence;
        *fence = next_fence(line, *fence);
        if before.is_some() || fence.is_some() {
            continue;
        }
        match column_start {
            None if is_line(line, COLUMN_OPEN) => column_start = Some(index + 1),
            None if is_line(line, LAYOUT_CLOSE) => return (MIN_COLUMNS..=MAX_COLUMNS).contains(&columns.len()).then_some((columns, index)),
            None if !line.trim().is_empty() => return None,
            Some(first) if is_line(line, COLUMN_CLOSE) => {
                columns.push(lines[first..index].join("\n"));
                column_start = None;
            }
            Some(_) if is_line(line, LAYOUT_CLOSE) || is_line(line, COLUMN_OPEN) || is_line(line, LAYOUT_OPEN) => return None,
            _ => {}
        }
    }
    None
}

pub fn split(markdown: &str) -> Vec<Segment> {
    if !markdown.contains(LAYOUT_OPEN) {
        return vec![Segment::Text(markdown.to_string())];
    }
    let lines: Vec<&str> = markdown.split('\n').collect();
    let mut segments = Vec::new();
    let mut text_start = 0;
    let mut fence = None;
    let mut index = 0;
    while index < lines.len() {
        let after_blank = index == 0 || lines[index - 1].trim().is_empty();
        if fence.is_none() && after_blank && is_line(lines[index], LAYOUT_OPEN) {
            let mut layout_fence = None;
            if let Some((columns, end)) = read_layout(&lines, index, &mut layout_fence) {
                segments.push(Segment::Text(lines[text_start..index].join("\n")));
                segments.push(Segment::Columns(columns));
                index = end + 1;
                text_start = index;
                continue;
            }
        }
        fence = next_fence(lines[index], fence);
        index += 1;
    }
    segments.push(Segment::Text(lines[text_start..].join("\n")));
    segments
}
