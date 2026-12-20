use crate::calendar::Moment;

pub(crate) fn fill(text: &str, moment: &Moment, title: &str) -> String {
    let mut result = String::with_capacity(text.len());
    let mut rest = text;
    while let Some(start) = rest.find("{{") {
        result.push_str(&rest[..start]);
        rest = &rest[start..];
        let known = [("{{date}}", moment.date), ("{{time}}", moment.time), ("{{title}}", title)];
        match known.iter().find(|(name, _)| rest.starts_with(name)) {
            Some((name, value)) => {
                result.push_str(value);
                rest = &rest[name.len()..];
            }
            None => {
                result.push_str("{{");
                rest = &rest[2..];
            }
        }
    }
    result.push_str(rest);
    result
}

fn json_escaped(text: &str) -> String {
    let quoted = serde_json::to_string(text).unwrap_or_default();
    let inner = quoted.strip_prefix('"').and_then(|text| text.strip_suffix('"'));
    inner.unwrap_or_default().to_string()
}

pub(crate) fn fill_json(content: &str, moment: &Moment, title: &str) -> String {
    fill(content, moment, &json_escaped(title))
}
