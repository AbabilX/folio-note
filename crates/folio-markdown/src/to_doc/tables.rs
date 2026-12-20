use crate::node;
use pulldown_cmark::Alignment;
use serde_json::{Value, json};

pub struct TableFrame {
    alignments: Vec<Alignment>,
    rows: Vec<Vec<Value>>,
    cells: Vec<Value>,
    pub in_head: bool,
}

impl TableFrame {
    pub fn new(alignments: Vec<Alignment>) -> TableFrame {
        TableFrame { alignments, rows: Vec::new(), cells: Vec::new(), in_head: false }
    }

    pub fn add_cell(&mut self, paragraph: Value) {
        if self.cells.len() < self.alignments.len().max(1) {
            self.cells.push(paragraph);
        }
    }

    pub fn finish_row(&mut self) {
        let mut cells = std::mem::take(&mut self.cells);
        let width = self.alignments.len().max(1);
        cells.resize_with(width, || node::block("paragraph", vec![]));
        let kind = if self.in_head { "tableHeader" } else { "tableCell" };
        let row = cells.into_iter().enumerate().map(|(column, paragraph)| self.cell(kind, column, paragraph)).collect();
        self.rows.push(row);
    }

    pub fn into_node(self) -> Value {
        let rows: Vec<Value> = self.rows.into_iter().map(|cells| node::block("tableRow", cells)).collect();
        node::block("table", rows)
    }

    fn cell(&self, kind: &str, column: usize, paragraph: Value) -> Value {
        let align = match self.alignments.get(column) {
            Some(Alignment::Left) => json!("left"),
            Some(Alignment::Center) => json!("center"),
            Some(Alignment::Right) => json!("right"),
            _ => Value::Null,
        };
        let attrs = json!({"colspan": 1, "rowspan": 1, "colwidth": null, "align": align, "background": null});
        node::block_with_attrs(kind, attrs, vec![paragraph])
    }
}
