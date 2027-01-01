//! Excel and OpenDocument sheets as tables with the names of rows and columns.
//! Only used cells take room: a lonely cell far away adds one row and column.
use calamine::{Data, DataRef, DataType, Reader, Sheets, SheetVisible, open_workbook_auto_from_rs};
use std::collections::{BTreeMap, BTreeSet};
use std::io::Cursor;

const DAMAGED: &str = "this spreadsheet could not be read (it may be damaged or password-protected)";
const MAX_CELLS: usize = 200_000;
const MAX_CELL_CHARS: usize = 2_000;

type Book<'a> = Sheets<Cursor<&'a [u8]>>;
type Rows = BTreeMap<u32, BTreeMap<u32, String>>;

fn column_name(column: u32) -> String {
    let (mut left, mut name) = (column + 1, String::new());
    while left > 0 {
        name.insert(0, char::from(b'A' + ((left - 1) % 26) as u8));
        left = (left - 1) / 26;
    }
    name
}

fn cell_text(cell: &impl DataType) -> String {
    let text = if cell.is_datetime() || cell.is_datetime_iso() {
        cell.as_datetime().map(|moment| moment.format("%Y-%m-%d %H:%M").to_string().trim_end_matches(" 00:00").to_string())
    } else {
        cell.get_bool().map(|yes| if yes { "TRUE" } else { "FALSE" }.to_string())
    };
    let text = text.or_else(|| cell.get_error().map(ToString::to_string)).or_else(|| cell.as_string()).or_else(|| cell.get_datetime_iso().or(cell.get_duration_iso()).map(str::to_string)).unwrap_or_default();
    text.chars().take(MAX_CELL_CHARS).collect::<String>().split_whitespace().collect::<Vec<_>>().join(" ")
}

/// Puts a cell in its place. False once there are too many.
fn add(rows: &mut Rows, count: &mut usize, (row, column): (u32, u32), cell: &impl DataType) -> bool {
    let text = cell_text(cell);
    if !text.is_empty() {
        *count += 1;
        rows.entry(row).or_default().insert(column, text);
    }
    *count < MAX_CELLS
}

fn rows_of(book: &mut Book, name: &str, count: &mut usize) -> Result<Rows, String> {
    let mut rows = Rows::new();
    if let Sheets::Xlsx(book) = book {
        let mut cells = book.worksheet_cells_reader(name).map_err(|_| DAMAGED.to_string())?;
        while let Some(cell) = cells.next_cell().map_err(|_| DAMAGED.to_string())? {
            if !add(&mut rows, count, cell.get_position(), cell.get_value() as &DataRef) {
                break;
            }
        }
        return Ok(rows);
    }
    let range = book.worksheet_range(name).map_err(|_| DAMAGED.to_string())?;
    let (top, left) = range.start().unwrap_or_default();
    for (row, column, cell) in range.used_cells() {
        if !add(&mut rows, count, (top + row as u32, left + column as u32), cell as &Data) {
            break;
        }
    }
    Ok(rows)
}

fn table(rows: &Rows) -> String {
    let columns: BTreeSet<u32> = rows.values().flat_map(|row| row.keys().copied()).collect();
    let line = |first: String, cells: Vec<String>| format!("| {first} | {} |", cells.join(" | "));
    let mut lines = vec![line(String::new(), columns.iter().map(|column| column_name(*column)).collect()), line("---".into(), vec!["---".into(); columns.len()])];
    for (number, row) in rows {
        let cells = columns.iter().map(|column| row.get(column).map_or(String::new(), |text| text.replace('|', "\\|"))).collect();
        lines.push(line((number + 1).to_string(), cells));
    }
    lines.join("\n")
}

pub fn read(bytes: &[u8]) -> Result<String, String> {
    let mut book = open_workbook_auto_from_rs(Cursor::new(bytes)).map_err(|_| DAMAGED.to_string())?;
    let sheets: Vec<(String, bool)> = book.sheets_metadata().iter().map(|sheet| (sheet.name.clone(), sheet.visible != SheetVisible::Visible)).collect();
    let (mut parts, mut count) = (Vec::new(), 0);
    for (name, hidden) in sheets {
        if count >= MAX_CELLS {
            parts.push(format!("[Only the first {MAX_CELLS} filled cells were read. The rest of this file was left out.]"));
            break;
        }
        let rows = rows_of(&mut book, &name, &mut count)?;
        let body = if rows.is_empty() { "(empty)".to_string() } else { table(&rows) };
        parts.push(format!("## Sheet: {name}{}\n\n{body}", if hidden { " (hidden)" } else { "" }));
    }
    Ok(parts.join("\n\n"))
}

#[cfg(test)]
mod tests {
    use super::column_name;

    #[test]
    fn columns_are_named_as_in_excel() {
        for (column, name) in [(0, "A"), (25, "Z"), (26, "AA"), (701, "ZZ"), (702, "AAA"), (16383, "XFD")] {
            assert_eq!(column_name(column), name);
        }
    }
}
