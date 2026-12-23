use super::database_cells::{built_in_value, cell, field_value, table_row};
use super::database_describe::structure;
use super::{Context, args};
use folio_store::{DatabaseRow, DatabaseSnapshot};
use serde_json::Value;

const DEFAULT_LIMIT: i64 = 50;
const MAX_LIMIT: i64 = 200;
const MAX_TABLE_BYTES: usize = 200_000;
const SHOWN_BUILT_INS: [(&str, &str); 4] = [("status", "Status"), ("date", "Date"), ("tags", "Tags"), ("url", "Link")];

fn used_built_ins(rows: &[DatabaseRow]) -> Vec<(&'static str, &'static str)> {
    let used = |key: &str| rows.iter().any(|row| !built_in_value(&row.properties, key).is_empty());
    SHOWN_BUILT_INS.into_iter().filter(|(key, _)| used(key)).collect()
}

fn row_line(snapshot: &DatabaseSnapshot, built_ins: &[(&str, &str)], row: &DatabaseRow) -> String {
    let mut cells = vec![row.node.id.to_string(), cell(&row.node.title)];
    cells.extend(snapshot.fields.iter().map(|field| cell(&field_value(field, row.values.get(&field.id)))));
    cells.extend(built_ins.iter().map(|(key, _)| cell(&built_in_value(&row.properties, key))));
    table_row(&cells)
}

fn header(snapshot: &DatabaseSnapshot, built_ins: &[(&str, &str)]) -> String {
    let mut names = vec!["page".to_string(), "Title".to_string()];
    names.extend(snapshot.fields.iter().map(|field| cell(&field.name)));
    names.extend(built_ins.iter().map(|(_, label)| label.to_string()));
    let rule = vec!["---".to_string(); names.len()];
    format!("{}\n{}", table_row(&names), table_row(&rule))
}

fn table(snapshot: &DatabaseSnapshot, offset: usize, limit: usize) -> String {
    let total = snapshot.rows.len();
    if total == 0 {
        return "No rows yet.".to_string();
    }
    if offset >= total {
        return format!("Offset {offset} is past the last row ({total} rows).");
    }
    let built_ins = used_built_ins(&snapshot.rows);
    let (mut lines, mut size) = (Vec::new(), 0);
    for row in snapshot.rows.iter().skip(offset).take(limit) {
        if size > MAX_TABLE_BYTES {
            break;
        }
        let line = row_line(snapshot, &built_ins, row);
        size += line.len();
        lines.push(line);
    }
    let range = format!("Rows {}-{} of {total} (in cells, \\| is a pipe and \\n a line break):", offset + 1, offset + lines.len());
    format!("{range}\n{}\n{}", header(snapshot, &built_ins), lines.join("\n"))
}

pub fn read_database(context: &Context, arguments: &Value) -> Result<String, String> {
    let database_id = args::id(arguments, "database_id")?;
    let limit = args::optional_integer(arguments, "limit")?.unwrap_or(DEFAULT_LIMIT).clamp(1, MAX_LIMIT) as usize;
    let offset = args::optional_integer(arguments, "offset")?.unwrap_or(0).max(0) as usize;
    let snapshot = context.store.get_database(database_id)?;
    let count = match snapshot.rows.len() {
        1 => "1 row".to_string(),
        count => format!("{count} rows"),
    };
    let title = &snapshot.node.title;
    Ok(format!("Database {database_id} \"{title}\" · {count}\n{}\n{}", structure(&snapshot), table(&snapshot, offset, limit)))
}
