//! A page or folder that somebody else shared. Everything in it is a stranger's data.
mod download;
mod look;
mod save;
mod stranger_file;
mod write;

pub use look::{Opened, look};
pub use save::{Target, save_opened};
