use quick_xml::events::BytesStart;

#[derive(Default)]
pub struct Table {
    pub rows: Vec<Vec<String>>,
    pub cell: Option<String>,
    pub row: Vec<String>,
    pub depth: usize,
}

pub fn table_markdown(rows: &[Vec<String>]) -> String {
    let width = rows.iter().map(Vec::len).max().unwrap_or(0);
    if width == 0 {
        return String::new();
    }
    let line = |cells: Vec<String>| format!("| {} |", cells.join(" | "));
    let padded = |row: &Vec<String>| (0..width).map(|index| row.get(index).map_or(String::new(), |cell| cell.replace('|', "\\|"))).collect::<Vec<_>>();
    let mut lines = vec![line(padded(&rows[0])), line(vec!["---".to_string(); width])];
    lines.extend(rows[1..].iter().map(|row| line(padded(row))));
    lines.join("\n")
}

pub fn attribute(tag: &BytesStart, wanted: &str) -> String {
    tag.attributes()
        .with_checks(false)
        .flatten()
        .find(|attribute| attribute.key.local_name().as_ref() == wanted)
        .map(|attribute| attribute.value.to_string())
        .unwrap_or_default()
}

pub fn heading_level(style: &str) -> usize {
    if style == "Title" {
        return 1;
    }
    let digits = style.strip_prefix("Heading").unwrap_or("");
    digits.parse::<usize>().map_or(0, |level| level.clamp(1, 6))
}
