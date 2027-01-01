mod agent_changes;
mod agent_icons;
mod agent_search;
mod agent_search_any;
mod agent_search_exact;
mod agent_search_pages;
mod agent_search_rows;
mod agent_search_strict;
mod agent_search_words;
mod agent_spaces;
mod agent_writes;
mod attachments;
mod calendar;
mod backup;
mod backlinks;
mod copy_tree;
mod daily;
mod database_body;
mod database_cleanup;
mod database_copy;
mod database_fields;
mod database_rules;
mod database_schema;
mod database_snapshot;
mod database_value_rules;
mod database_values;
mod database_views;
mod databases;
mod depth;
mod duplicate;
mod essentials;
mod favorites;
mod file_map;
pub mod files;
mod inbox;
pub mod icon_gallery;
mod node_moves;
mod nodes;
pub mod old_data;
mod page_links;
mod page_shares;
mod page_settings;
mod pdf_requests;
mod pin_hash;
mod pin_lock;
mod pin_rules;
mod pages;
mod place;
mod previews;
mod properties;
mod property_cleanup;
mod property_rules;
mod recent;
mod profile;
mod match_query;
mod rules;
mod schema;
mod search;
mod search_index;
mod text_search;
mod space_theme;
mod starter_templates;
mod tag_search;
mod task_add;
mod task_changes;
mod task_date_edit;
mod task_date_find;
mod task_doc;
mod page_tasks;
mod spaces;
mod template_text;
mod templates;
mod trash;
mod unsaved_files;
mod versions;
mod write_scope;

#[cfg(test)]
mod tests;

pub const DATABASE_FILE: &str = "folio.db";

pub use agent_changes::AgentChange;
pub use agent_icons::{agent_node_icon, emoji_icon};
pub use agent_search_rows::RowValue;
pub use agent_search::{AgentHit, AgentKind, AgentQuery, AgentResults};
pub use agent_spaces::MAX_SPACES;
pub use attachments::Attachment;
pub use calendar::{Moment, utc_date_time};
pub use daily::{DAILY_TEMPLATE, DailyNote, JOURNAL_FOLDER};
pub use database_fields::DatabaseField;
pub use database_rules::FieldOption;
pub use database_snapshot::{DatabaseRow, DatabaseSnapshot, RowFields};
pub use database_views::DatabaseViewInfo;
pub use backlinks::{Backlink, Backlinks, link_snippet};
pub use essentials::MAX_ESSENTIALS;
pub use file_map::{FileMap, MapEdge, MapNode, extract_page_links};
pub use nodes::Node;
pub use page_shares::PageShare;
pub use page_tasks::TaskEntry;
pub use property_rules::key_of as name_key;
pub use task_date_find::block_date;
pub use pages::Page;
pub use pin_lock::{LockStatus, PinCheck};
pub use place::NodePlace;
pub use pdf_requests::{MAX_WAITING_PDFS, PDF_REQUEST_MAX_AGE_MS, PdfProgress};
pub use previews::{MAX_PENDING_PREVIEWS, MAX_PREVIEW_MARKDOWN_BYTES, MAX_PREVIEW_TITLE_CHARS, PREVIEW_MAX_AGE_MS, PreviewRequest, preview_doc};
pub use profile::Profile;
pub use properties::{PageProperties, PropertiesChange};
pub use tag_search::{PageFilter, TagCount};
pub use rules::MAX_DEPTH;
pub use match_query::match_expression;
pub use search::SearchCandidate;
pub use text_search::TextMatch;
pub use space_theme::SpaceTheme;
pub use starter_templates::TEMPLATES_FOLDER;
pub use spaces::Space;
pub use versions::{PageVersion, PageVersionBody};

use rusqlite::Connection;
use std::path::Path;
use std::thread;
use std::time::{Duration, Instant};

const DEFAULT_WAIT: Duration = Duration::from_secs(5);
const RETRY_PAUSE: Duration = Duration::from_millis(25);

fn is_busy(error: &str) -> bool {
    error.contains("locked") || error.contains("busy")
}

pub struct Store {
    conn: Connection,
}

pub type Result<T> = std::result::Result<T, String>;

pub(crate) fn db_err(e: rusqlite::Error) -> String {
    format!("database: {e}")
}

pub fn now_millis() -> i64 {
    let since_epoch = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default();
    since_epoch.as_millis() as i64
}

impl Store {
    pub fn open(path: &Path) -> Result<Self> {
        Self::open_waiting(path, DEFAULT_WAIT)
    }

    pub fn open_waiting(path: &Path, wait: Duration) -> Result<Self> {
        let deadline = Instant::now() + wait;
        loop {
            match Self::open_once(path, wait) {
                Err(error) if is_busy(&error) && Instant::now() < deadline => thread::sleep(RETRY_PAUSE),
                result => return result,
            }
        }
    }

    fn open_once(path: &Path, wait: Duration) -> Result<Self> {
        let conn = Connection::open(path).map_err(db_err)?;
        conn.busy_timeout(wait).map_err(db_err)?;
        Self::init(conn)
    }

    #[cfg(test)]
    pub fn open_in_memory() -> Result<Self> {
        Self::init(Connection::open_in_memory().map_err(db_err)?)
    }

    fn init(conn: Connection) -> Result<Self> {
        conn.pragma_update(None, "journal_mode", "WAL").map_err(db_err)?;
        conn.pragma_update(None, "foreign_keys", "ON").map_err(db_err)?;
        schema::create_tables(&conn)?;
        page_links::rename_old_page_links(&conn)?;
        search_index::create_search_index(&conn)?;
        let store = Self { conn };
        store.seed_spaces()?;
        store.clear_folder_pins()?;
        Ok(store)
    }
}
