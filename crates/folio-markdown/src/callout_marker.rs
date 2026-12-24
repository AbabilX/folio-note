const ICONS: [&str; 8] = ["💡", "ℹ️", "✅", "⚠️", "❗", "📌", "❓", "🔥"];
const DEFAULT_ICON: &str = ICONS[0];
const VARIATION: char = '\u{fe0f}';

pub fn read(text: &str) -> Option<(&'static str, &str)> {
    let (icon, rest) = ICONS.iter().find_map(|icon| Some((*icon, text.strip_prefix(icon.trim_end_matches(VARIATION))?)))?;
    let rest = rest.strip_prefix(VARIATION).unwrap_or(rest);
    match rest.chars().next() {
        None => Some((icon, "")),
        Some(' ') | Some('\n') => Some((icon, &rest[1..])),
        Some(_) => None,
    }
}

pub fn icon_of(stored: Option<&str>) -> &'static str {
    let wanted = stored.unwrap_or_default().trim_end_matches(VARIATION);
    ICONS.iter().copied().find(|icon| icon.trim_end_matches(VARIATION) == wanted).unwrap_or(DEFAULT_ICON)
}
