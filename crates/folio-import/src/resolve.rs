use crate::names::clean_name;
use crate::paths::{file_name, join_relative, percent_decode};
use std::collections::HashMap;

#[derive(Debug, Clone, PartialEq)]
pub enum Target {
    Page(i64),
    File(String),
}

#[derive(Default)]
pub struct Index {
    by_path: HashMap<String, Target>,
    by_name: HashMap<String, Target>,
}

fn without_markdown_extension(text: &str) -> &str {
    let lower = text.to_ascii_lowercase();
    if lower.ends_with(".md") { &text[..text.len() - 3] } else { text }
}

impl Index {
    fn remember_path(&mut self, key: &str, target: &Target) {
        self.by_path.entry(key.to_lowercase()).or_insert_with(|| target.clone());
    }

    fn remember_name(&mut self, key: &str, target: &Target) {
        self.by_name.entry(key.to_lowercase()).or_insert_with(|| target.clone());
    }

    pub fn add_page(&mut self, path: &str, id: i64) {
        let target = Target::Page(id);
        self.remember_path(path, &target);
        self.remember_path(without_markdown_extension(path), &target);
        self.remember_name(without_markdown_extension(file_name(path)), &target);
        self.remember_name(&clean_name(file_name(path)), &target);
    }

    pub fn add_file(&mut self, path: &str) {
        let target = Target::File(path.to_string());
        self.remember_path(path, &target);
        self.remember_name(file_name(path), &target);
    }

    pub fn wiki(&self, target: &str) -> Option<&Target> {
        let key = without_markdown_extension(target.trim()).to_lowercase();
        self.by_path.get(&key).or_else(|| self.by_name.get(file_name(&key)))
    }

    pub fn relative(&self, page_dir: &str, url: &str) -> Option<&Target> {
        let decoded = percent_decode(url);
        let near = join_relative(page_dir, &decoded).and_then(|path| self.by_path.get(&path.to_lowercase()));
        near.or_else(|| join_relative("", &decoded).and_then(|path| self.by_path.get(&path.to_lowercase())))
    }
}
