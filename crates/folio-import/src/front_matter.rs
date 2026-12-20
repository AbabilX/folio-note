fn is_fence(line: &str) -> bool {
    line.trim_end() == "---"
}

fn is_closing(line: &str) -> bool {
    matches!(line.trim_end(), "---" | "...")
}

fn code_block(yaml: &str) -> String {
    let mut fence = "```".to_string();
    while yaml.contains(&fence) {
        fence.push('`');
    }
    format!("{fence}yaml\n{yaml}\n{fence}\n\n")
}

pub fn split_front_matter(markdown: &str) -> (String, &str) {
    let Some((first, mut rest)) = markdown.split_once('\n') else {
        return (String::new(), markdown);
    };
    if !is_fence(first) {
        return (String::new(), markdown);
    }
    let mut inner = Vec::new();
    loop {
        let (line, after) = rest.split_once('\n').unwrap_or((rest, ""));
        if is_closing(line) {
            return (code_block(&inner.join("\n")), after);
        }
        if !rest.contains('\n') {
            return (String::new(), markdown);
        }
        inner.push(line.trim_end_matches('\r'));
        rest = after;
    }
}
