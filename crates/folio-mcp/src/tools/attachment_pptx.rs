use super::docx_parts::attribute;
use super::office_zip::{OfficeText, OfficeZip, Pictures};
use super::pptx_slide::{self, Slide};
use quick_xml::Reader;
use quick_xml::events::Event;

const MAIN_PART: &str = "ppt/presentation.xml";

/// The link ids of the slides, in the order they are shown.
fn slide_links(xml: &str) -> Result<Vec<String>, String> {
    let mut reader = Reader::from_str(xml);
    let mut links = Vec::new();
    loop {
        match reader.read_event().map_err(|_| pptx_slide::DAMAGED.to_string())? {
            Event::Start(tag) | Event::Empty(tag) if tag.local_name().as_ref() == "sldId" => links.push(link_id(&tag)),
            Event::Eof => return Ok(links),
            _ => {}
        }
    }
}

/// `r:id`, not the plain `id` beside it.
fn link_id(tag: &quick_xml::events::BytesStart) -> String {
    let named = tag.attributes().with_checks(false).flatten().find(|attribute| attribute.key.prefix().is_some() && attribute.key.local_name().as_ref() == "id");
    named.map_or_else(|| attribute(tag, "id"), |attribute| attribute.value.to_string())
}

fn slide_text(number: usize, slide: &Slide, notes: &str) -> String {
    let title = if slide.title.is_empty() { String::new() } else { format!(": {}", slide.title) };
    let hidden = if slide.hidden { " (hidden)" } else { "" };
    let mut blocks = vec![format!("## Slide {number}{title}{hidden}")];
    blocks.extend(slide.blocks.iter().cloned());
    if !notes.is_empty() {
        blocks.push(format!("Notes: {notes}"));
    }
    blocks.join("\n\n")
}

/// The text, and how many slides there are.
pub fn read(file: &mut OfficeZip) -> Result<(OfficeText, usize), String> {
    let main = file.xml(MAIN_PART)?.ok_or_else(|| file.not_readable())?;
    let parts = file.links_of(MAIN_PART)?;
    let mut pictures = Pictures::default();
    let mut slides = Vec::new();
    for link in slide_links(&main)? {
        let Some(part) = parts.get(&link) else { continue };
        let Some(xml) = file.xml(part)? else { continue };
        pictures.links = file.links_of(part)?;
        let slide = pptx_slide::read(&xml, &mut pictures)?;
        let notes_part = pictures.links.values().find(|part| part.contains("notesSlides/")).cloned();
        let notes_xml = notes_part.map(|part| file.xml(&part)).transpose()?.flatten();
        let notes = notes_xml.map(|xml| pptx_slide::read(&xml, &mut Pictures::default())).transpose()?;
        let notes = notes.map_or(String::new(), |notes| notes.blocks.join("\n"));
        slides.push(slide_text(slides.len() + 1, &slide, &notes));
    }
    Ok((OfficeText { text: slides.join("\n\n"), pictures: pictures.parts }, slides.len()))
}
