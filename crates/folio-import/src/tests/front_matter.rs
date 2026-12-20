use crate::front_matter::split_front_matter;

#[test]
fn front_matter_becomes_a_yaml_code_block() {
    let (front, rest) = split_front_matter("---\ntags: [a, b]\nstatus: done\n---\n# Title\nBody");
    assert_eq!(front, "```yaml\ntags: [a, b]\nstatus: done\n```\n\n");
    assert_eq!(rest, "# Title\nBody");
}

#[test]
fn text_without_front_matter_is_unchanged() {
    let (front, rest) = split_front_matter("# Title\n---\nx");
    assert_eq!(front, "");
    assert_eq!(rest, "# Title\n---\nx");
    let (front, rest) = split_front_matter("---\nnever closed");
    assert_eq!(front, "");
    assert_eq!(rest, "---\nnever closed");
}
