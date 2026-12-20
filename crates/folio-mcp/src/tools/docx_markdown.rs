use quick_xml::Reader;
use super::docx_parts::{Table, attribute, heading_level, table_markdown};
use quick_xml::events::{BytesRef, BytesStart, Event};

#[derive(Default)]
struct Paragraph {
    text: String,
    style: String,
    list: bool,
}

#[derive(Default)]
struct Walker {
    blocks: Vec<(bool, String)>,
    paragraph: Option<Paragraph>,
    table: Option<Table>,
    in_text: bool,
}

impl Walker {
    fn start(&mut self, tag: &BytesStart) {
        match tag.local_name().as_ref() {
            "p" => self.paragraph = Some(Paragraph::default()),
            "pStyle" => self.with_paragraph(|paragraph| paragraph.style = attribute(tag, "val")),
            "numPr" => self.with_paragraph(|paragraph| paragraph.list = true),
            "t" => self.in_text = true,
            "tab" | "br" | "cr" => self.add_text(" "),
            "tbl" => self.open_table(),
            "tr" => self.with_outer_table(|table| table.row.clear()),
            "tc" => self.with_outer_table(|table| table.cell = Some(String::new())),
            _ => {}
        }
    }

    fn end(&mut self, name: &str) {
        match name {
            "p" => self.close_paragraph(),
            "t" => self.in_text = false,
            "tc" => self.with_outer_table(|table| {
                let cell = table.cell.take().unwrap_or_default();
                table.row.push(cell.trim().to_string());
            }),
            "tr" => self.with_outer_table(|table| {
                let row = std::mem::take(&mut table.row);
                table.rows.push(row);
            }),
            "tbl" => self.close_table(),
            _ => {}
        }
    }

    fn with_paragraph(&mut self, change: impl FnOnce(&mut Paragraph)) {
        if let Some(paragraph) = self.paragraph.as_mut() {
            change(paragraph);
        }
    }

    fn with_outer_table(&mut self, change: impl FnOnce(&mut Table)) {
        if let Some(table) = self.table.as_mut().filter(|table| table.depth == 1) {
            change(table);
        }
    }

    fn open_table(&mut self) {
        self.table.get_or_insert_with(Table::default).depth += 1;
    }

    fn close_table(&mut self) {
        let Some(table) = self.table.as_mut() else { return };
        table.depth -= 1;
        if table.depth == 0 {
            let finished = self.table.take().unwrap_or_default();
            self.blocks.push((false, table_markdown(&finished.rows)));
        }
    }

    fn add_text(&mut self, text: &str) {
        if let Some(paragraph) = self.paragraph.as_mut() {
            paragraph.text.push_str(text);
        }
    }

    fn close_paragraph(&mut self) {
        let Some(paragraph) = self.paragraph.take() else { return };
        let text = paragraph.text.trim();
        if text.is_empty() {
            return;
        }
        if let Some(cell) = self.table.as_mut().and_then(|table| table.cell.as_mut()) {
            if !cell.is_empty() {
                cell.push(' ');
            }
            cell.push_str(text);
            return;
        }
        let level = heading_level(&paragraph.style);
        if level > 0 {
            self.blocks.push((false, format!("{} {text}", "#".repeat(level))));
        } else if paragraph.list || paragraph.style.starts_with("List") {
            self.blocks.push((true, format!("- {text}")));
        } else {
            self.blocks.push((false, text.to_string()));
        }
    }

    fn text(&mut self, text: &str) {
        if self.in_text {
            self.add_text(text);
        }
    }

    fn reference(&mut self, reference: &BytesRef) {
        let resolved = reference.resolve_char_ref().ok().flatten().map(String::from).or_else(|| {
            let known = [("amp", "&"), ("lt", "<"), ("gt", ">"), ("quot", "\""), ("apos", "'")];
            known.iter().find(|(name, _)| *name == &**reference).map(|(_, text)| text.to_string())
        });
        if let Some(text) = resolved {
            self.text(&text);
        }
    }

    fn finish(self) -> String {
        let mut out = String::new();
        let mut previous_list = false;
        for (index, (is_list, block)) in self.blocks.iter().enumerate() {
            if index > 0 {
                out.push_str(if *is_list && previous_list { "\n" } else { "\n\n" });
            }
            out.push_str(block);
            previous_list = *is_list;
        }
        out
    }
}

pub fn convert(xml: &str) -> Result<String, String> {
    let mut reader = Reader::from_str(xml);
    let mut walker = Walker::default();
    loop {
        match reader.read_event().map_err(|_| "this Word file's text is damaged and could not be read".to_string())? {
            Event::Start(tag) => walker.start(&tag),
            Event::Empty(tag) => {
                walker.start(&tag);
                walker.end(tag.local_name().as_ref());
            }
            Event::End(tag) => walker.end(tag.local_name().as_ref()),
            Event::Text(text) => walker.text(&text.xml10_content()),
            Event::GeneralRef(reference) => walker.reference(&reference),
            Event::Eof => break,
            _ => {}
        }
    }
    Ok(walker.finish())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn word(body: &str) -> String {
        format!(r#"<w:document xmlns:w="x"><w:body>{body}</w:body></w:document>"#)
    }

    #[test]
    fn headings_and_paragraphs() {
        let xml = word(r#"<w:p><w:pPr><w:pStyle w:val="Heading2"/></w:pPr><w:r><w:t>Hi</w:t></w:r></w:p><w:p><w:r><w:t>a</w:t><w:tab/><w:t>b</w:t></w:r></w:p>"#);
        assert_eq!(convert(&xml).unwrap(), "## Hi\n\na b");
    }

    #[test]
    fn nested_table_flattens_into_its_cell() {
        let inner = r#"<w:tbl><w:tr><w:tc><w:p><w:r><w:t>in</w:t></w:r></w:p></w:tc></w:tr></w:tbl>"#;
        let xml = word(&format!(r#"<w:tbl><w:tr><w:tc><w:p><w:r><w:t>out</w:t></w:r></w:p>{inner}</w:tc></w:tr></w:tbl>"#));
        assert_eq!(convert(&xml).unwrap(), "| out in |\n| --- |");
    }

    #[test]
    fn deleted_text_and_empty_paragraphs_are_skipped() {
        let xml = word(r#"<w:p/><w:p><w:r><w:delText>gone</w:delText></w:r></w:p>"#);
        assert_eq!(convert(&xml).unwrap(), "");
    }

    #[test]
    fn broken_xml_is_an_error() {
        assert!(convert("<w:p><w:t>x</w:q>").is_err());
    }
}
