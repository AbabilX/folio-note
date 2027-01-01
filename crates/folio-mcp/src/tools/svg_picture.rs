//! Turns a drawing (SVG text) into a PNG. Pictures inside the drawing are left
//! out, so neither a file of this computer nor an address can get into it.
use super::worker::{self, WorkerProblem};
use resvg::{tiny_skia, usvg};
use std::io::Write;
use std::process::ExitCode;
use std::time::Duration;

pub const MAX_SVG_BYTES: usize = 200_000;
/// The longer side of every picture.
const PICTURE_SIDE: f32 = 1600.0;
const MAX_PNG_BYTES: u64 = 40 * 1024 * 1024;
const DRAW_TIME: Duration = Duration::from_secs(20);
const WORKER_FLAG: &str = "--picture-worker";
const NOT_A_DRAWING: &str = "svg could not be drawn. Give one complete <svg> with xmlns=\"http://www.w3.org/2000/svg\" and a viewBox";

pub fn worker_requested(args: &[String]) -> bool {
    args.first().is_some_and(|flag| flag == WORKER_FLAG)
}

pub fn worker_main() -> ExitCode {
    let png = worker::read_input(MAX_SVG_BYTES).and_then(|bytes| String::from_utf8(bytes).ok()).and_then(|svg| draw(&svg));
    let written = png.is_some_and(|png| std::io::stdout().lock().write_all(&png).is_ok());
    if written { ExitCode::SUCCESS } else { ExitCode::FAILURE }
}

fn side(length: f32, scale: f32) -> u32 {
    (length * scale).round().clamp(1.0, PICTURE_SIDE) as u32
}

fn draw(svg: &str) -> Option<Vec<u8>> {
    let fonts = usvg::FontdbResolver::system();
    let no_pictures = usvg::ImageHrefResolver { resolve_data: Box::new(|_, _, _, _| None), resolve_string: Box::new(|_, _, _| None) };
    let resolvers = usvg::Resolvers { image_href: no_pictures, font: &fonts };
    let tree = usvg::Tree::from_str(svg, &usvg::Options::default(), &resolvers).ok()?;
    let (width, height) = (tree.size().width(), tree.size().height());
    let scale = PICTURE_SIDE / width.max(height);
    let mut picture = tiny_skia::Pixmap::new(side(width, scale), side(height, scale))?;
    resvg::render(&tree, tiny_skia::Transform::from_scale(scale, scale), &mut picture.as_mut());
    picture.encode_png().ok()
}

pub fn to_png(svg: &str) -> Result<Vec<u8>, String> {
    if svg.len() > MAX_SVG_BYTES {
        return Err(format!("svg is too long (max {MAX_SVG_BYTES} bytes)"));
    }
    match worker::run(&[WORKER_FLAG.to_string()], svg.as_bytes().to_vec(), DRAW_TIME, MAX_PNG_BYTES) {
        Ok(png) if png.starts_with(b"\x89PNG") && png.ends_with(b"IEND\xaeB`\x82") => Ok(png),
        Ok(_) => Err(NOT_A_DRAWING.to_string()),
        Err(WorkerProblem::TookTooLong) => Err("this drawing took too long and was stopped. Make it simpler".to_string()),
        Err(WorkerProblem::NotStarted) => Err("the drawing tool could not start".to_string()),
    }
}
