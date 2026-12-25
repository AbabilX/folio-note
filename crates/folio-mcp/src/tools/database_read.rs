mod column;
mod filter;
mod operand;
mod shown;
mod sort;

use super::database_cells::{built_in_value, cell, field_value, table_row};
use super::database_describe::structure;
use super::{Context, args};
use filter::conditions;
use shown::{Shown, shown_columns};
use sort::sort_of;
use folio_store::{DatabaseRow, DatabaseSnapshot};
use serde_json::Value;

const DEFAULT_LIMIT: i64 = 50;
const MAX_LIMIT: i64 = 200;
const MAX_TABLE_BYTES: usize = 200_000;

fn row_line(shown: &Shown, row: &DatabaseRow) -> String {
    let mut cells = vec![row.node.id.to_string(), cell(&row.node.title)];
    cells.extend(shown.fields.iter().map(|field| cell(&field_value(field, row.values.get(&field.id)))));
    cells.extend(shown.built_ins.iter().map(|(key, _)| cell(&built_in_value(&row.properties, key))));
    table_row(&cells)
}

fn header(shown: &Shown) -> String {
    let mut names = vec!["page".to_string(), "Title".to_string()];
    names.extend(shown.fields.iter().map(|field| cell(&field.name)));
    names.extend(shown.built_ins.iter().map(|(_, label)| label.to_string()));
    let rule = vec!["---".to_string(); names.len()];
    format!("{}\n{}", table_row(&names), table_row(&rule))
}

fn table(shown: &Shown, rows: &[&DatabaseRow], offset: usize, limit: usize) -> String {
    let total = rows.len();
    if offset >= total {
        return format!("Offset {offset} is past the last row ({total} rows).");
    }
    let (mut lines, mut size) = (Vec::new(), 0);
    for row in rows.iter().skip(offset).take(limit) {
        if size > MAX_TABLE_BYTES {
            break;
        }
        let line = row_line(shown, row);
        size += line.len();
        lines.push(line);
    }
    let range = format!("Rows {}-{} of {total} (in cells, \\| is a pipe and \\n a line break):", offset + 1, offset + lines.len());
    format!("{range}\n{}\n{}", header(shown), lines.join("\n"))
}

fn counted(count: usize) -> String {
    if count == 1 { "1 row".to_string() } else { format!("{count} rows") }
}

fn chosen_rows(snapshot: &DatabaseSnapshot, arguments: &Value) -> Result<(String, String), String> {
    let limit = args::optional_integer(arguments, "limit")?.unwrap_or(DEFAULT_LIMIT).clamp(1, MAX_LIMIT) as usize;
    let offset = args::optional_integer(arguments, "offset")?.unwrap_or(0).max(0) as usize;
    let wanted = conditions(&snapshot.fields, &arguments["where"])?;
    let sort = sort_of(&snapshot.fields, &arguments["sort"])?;
    let shown = shown_columns(snapshot, &arguments["columns"])?;
    let mut rows: Vec<&DatabaseRow> = snapshot.rows.iter().collect();
    let mut matched = String::new();
    if let Some(wanted) = wanted {
        rows.retain(|row| wanted.iter().all(|condition| condition.holds(row)));
        matched = format!("\n{} of {} rows match", rows.len(), snapshot.rows.len());
    }
    if let Some(sort) = sort {
        sort.apply(&mut rows);
    }
    let text = match (snapshot.rows.is_empty(), rows.is_empty()) {
        (true, _) => "No rows yet.".to_string(),
        (_, true) => "No rows to show.".to_string(),
        _ => table(&shown, &rows, offset, limit),
    };
    Ok((matched, text))
}

pub fn read_database(context: &Context, arguments: &Value) -> Result<String, String> {
    let database_id = args::id(arguments, "database_id")?;
    let snapshot = context.store.get_database(database_id)?;
    let (matched, table) = chosen_rows(&snapshot, arguments)?;
    let (title, count) = (&snapshot.node.title, counted(snapshot.rows.len()));
    Ok(format!("Database {database_id} \"{title}\" · {count}\n{}{matched}\n{table}", structure(&snapshot)))
}
