use super::docx_parts::{Table, attribute, table_markdown};
use super::office_zip::{Pictures, character_of};
use quick_xml::Reader;
use quick_xml::events::{BytesStart, Event};

pub const DAMAGED: &str = "this PowerPoint file's text is damaged and could not be read";
/// Page furniture that is the same on every slide.
const SKIPPED_PLACES: [&str; 3] = ["sldNum", "dt", "ftr"];

#[derive(Default)]
pub struct Slide {
    pub title: String,
    pub blocks: Vec<String>,
    pub hidden: bool,
}

#[derive(Default)]
struct Walker {
    slide: Slide,
    /// What kind of box the text is in: "title", "body", …
    place: String,
    paragraph: String,
    table: Option<Table>,
    in_text: bool,
}

impl Walker {
    fn start(&mut self, tag: &BytesStart, pictures: &mut Pictures) {
        match tag.local_name().as_ref() {
            "sld" => self.slide.hidden = attribute(tag, "show") == "0",
            "sp" => self.place.clear(),
            "ph" => self.place = attribute(tag, "type"),
            "p" => self.paragraph.clear(),
            "t" => self.in_text = true,
            "br" | "tab" => self.paragraph.push(' '),
            "tbl" => self.table = Some(Table::default()),
            "tc" => self.with_table(|table| table.cell = Some(String::new())),
            "blip" => self.slide.blocks.extend(pictures.mark(&attribute(tag, "embed"))),
            "chart" => self.slide.blocks.push("[chart: its numbers are not read]".to_string()),
            _ => {}
        }
    }

    fn end(&mut self, name: &str) {
        match name {
            "sp" => self.place.clear(),
            "p" => self.close_paragraph(),
            "t" => self.in_text = false,
            "tc" => self.with_table(|table| table.row.push(table.cell.take().unwrap_or_default())),
            "tr" => self.with_table(|table| table.rows.push(std::mem::take(&mut table.row))),
            "tbl" => self.slide.blocks.extend(self.table.take().map(|table| table_markdown(&table.rows))),
            _ => {}
        }
    }

    fn with_table(&mut self, change: impl FnOnce(&mut Table)) {
        if let Some(table) = self.table.as_mut() {
            change(table);
        }
    }

    fn close_paragraph(&mut self) {
        let text = std::mem::take(&mut self.paragraph).trim().to_string();
        if text.is_empty() || SKIPPED_PLACES.contains(&self.place.as_str()) {
            return;
        }
        if let Some(cell) = self.table.as_mut().and_then(|table| table.cell.as_mut()) {
            *cell = format!("{cell} {text}").trim().to_string();
        } else if self.place == "title" || self.place == "ctrTitle" {
            self.slide.title = format!("{} {text}", self.slide.title).trim().to_string();
        } else {
            self.slide.blocks.push(text);
        }
    }

    fn text(&mut self, text: &str) {
        if self.in_text {
            self.paragraph.push_str(text);
        }
    }
}

pub fn read(xml: &str, pictures: &mut Pictures) -> Result<Slide, String> {
    let mut reader = Reader::from_str(xml);
    let mut walker = Walker::default();
    loop {
        match reader.read_event().map_err(|_| DAMAGED.to_string())? {
            Event::Start(tag) => walker.start(&tag, pictures),
            Event::Empty(tag) => {
                walker.start(&tag, pictures);
                walker.end(tag.local_name().as_ref());
            }
            Event::End(tag) => walker.end(tag.local_name().as_ref()),
            Event::Text(text) => walker.text(&text.xml10_content()),
            Event::GeneralRef(reference) => walker.text(&character_of(&reference).unwrap_or_default()),
            Event::Eof => return Ok(walker.slide),
            _ => {}
        }
    }
}
