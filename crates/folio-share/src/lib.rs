//! Sharing one page or folder by link (`ababilx/FOLIO_SHARE.md`), and saving
//! what somebody else shared.
//!
//! Nothing here runs by itself: every request follows a press of a button. The
//! sign-in token only ever goes to the API, never to an upload address or to
//! the server of the files.
mod answer;
mod api;
mod clean;
mod code;
mod content;
mod depth;
mod document;
mod file_type;
mod limits;
mod links;
mod meter;
mod open;
mod page;
mod preview;
mod problem;
mod send;
mod shared_file;
mod time;
mod upload;

pub use api::Api;
pub use code::{LINK_SITE, code_from_deep_link, code_from_text, is_code};
pub use content::{Content, Folder, Item};
pub use meter::Meter;
pub use open::{Opened, Target, look, save_opened};
pub use page::SharePage;
pub use preview::{Preview, TooLarge, preview};
pub use problem::Problem;
pub use send::{LiveLink, Sharing};
