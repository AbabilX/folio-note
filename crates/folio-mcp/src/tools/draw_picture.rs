use super::files::add_to_page;
use super::{Context, args, svg_picture};
use serde_json::Value;

/// A plain file name that ends in .png, whatever the agent wrote.
fn png_name(wanted: &str) -> Result<String, String> {
    let plain = wanted.rsplit(['/', '\\']).next().unwrap_or_default().trim();
    let without_type = [".png", ".svg"].iter().find_map(|ending| plain.strip_suffix(ending)).unwrap_or(plain).trim();
    if without_type.is_empty() {
        return Err("name is empty: say what the picture shows".to_string());
    }
    let short: String = without_type.chars().take(150).collect();
    Ok(format!("{short}.png"))
}

pub fn draw_picture(context: &Context, arguments: &Value) -> Result<String, String> {
    let page_id = args::id(arguments, "page_id")?;
    let name = png_name(args::text(arguments, "name")?)?;
    let svg = args::text(arguments, "svg")?;
    context.store.check_unlocked(page_id)?;
    context.store.get_page(page_id)?;
    add_to_page(context, arguments, page_id, "draw_picture", &name, &svg_picture::to_png(svg)?)
}

#[cfg(test)]
mod tests {
    use super::png_name;

    #[test]
    fn the_name_is_a_plain_png_name() {
        for (wanted, name) in [("Apple", "Apple.png"), ("a.png", "a.png"), ("a.svg", "a.png"), ("../x/b.svg", "b.png"), ("আপেল", "আপেল.png")] {
            assert_eq!(png_name(wanted).unwrap(), name);
        }
        assert!(png_name("  ").is_err() && png_name("a/").is_err() && png_name(".png").is_err());
        assert_eq!(png_name(&"x".repeat(500)).unwrap().len(), 154);
    }
}
