//! "Show the user my output": an outside AI calls the folio-mcp tool
//! `show_preview`, which queues a row in the shared database. The watcher here
//! takes each row once and opens a preview window for it. Nothing becomes a page
//! unless the user presses Save in that window.
pub mod commands;
mod rules;
mod watcher;
mod window;

use folio_store::PreviewRequest;
use std::collections::HashMap;
use std::sync::Mutex;
use std::sync::atomic::{AtomicU64, Ordering};
use tauri::{Manager, Window, WindowEvent};

pub use watcher::start_watcher;

/// Previews that have a window open, by window key.
#[derive(Default)]
pub struct OpenPreviews {
    next_key: AtomicU64,
    by_key: Mutex<HashMap<u64, PreviewRequest>>,
}

/// The space the main window shows; the default place to save a preview.
#[derive(Default)]
pub struct ActiveSpace(pub Mutex<Option<i64>>);

impl OpenPreviews {
    fn add(&self, preview: PreviewRequest) -> u64 {
        let key = self.next_key.fetch_add(1, Ordering::SeqCst) + 1;
        if let Ok(mut map) = self.by_key.lock() {
            map.insert(key, preview);
        }
        key
    }

    fn get(&self, key: u64) -> Option<PreviewRequest> {
        self.by_key.lock().ok()?.get(&key).cloned()
    }

    fn count(&self) -> usize {
        self.by_key.lock().map(|map| map.len()).unwrap_or(usize::MAX)
    }

    fn remove(&self, key: u64) {
        if let Ok(mut map) = self.by_key.lock() {
            map.remove(&key);
        }
    }
}

pub fn on_window_event(window: &Window, event: &WindowEvent) {
    if !matches!(event, WindowEvent::Destroyed) {
        return;
    }
    if let Some(key) = rules::key_from_label(window.label()) {
        window.state::<OpenPreviews>().remove(key);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn preview(title: &str) -> PreviewRequest {
        PreviewRequest { id: 1, title: title.into(), markdown: "x".into(), created_at: 0 }
    }

    #[test]
    fn every_window_gets_its_own_key_even_when_row_ids_repeat() {
        let open = OpenPreviews::default();
        let first = open.add(preview("a"));
        let second = open.add(preview("b"));
        assert_ne!(first, second);
        assert_eq!(open.get(first).unwrap().title, "a");
        open.remove(first);
        assert!(open.get(first).is_none());
        assert_eq!(open.get(second).unwrap().title, "b");
    }
}
