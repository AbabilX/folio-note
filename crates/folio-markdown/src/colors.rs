pub const COLOR_NAMES: [&str; 8] = ["gray", "brown", "orange", "yellow", "green", "blue", "purple", "red"];

pub fn is_color_name(name: &str) -> bool {
    COLOR_NAMES.contains(&name)
}

pub fn allowed_color(value: Option<&str>) -> Option<String> {
    value.filter(|name| is_color_name(name)).map(String::from)
}
