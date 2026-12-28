//! A page that somebody else shared. Everything in it is a stranger's data.
mod download;
mod look;
mod save;
mod stranger_file;

pub use look::{Opened, look};
pub use save::{Target, save_opened};
