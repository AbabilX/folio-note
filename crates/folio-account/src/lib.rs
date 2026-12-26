//! Folio Note's optional sign-in with an AbabilX account.
//!
//! It only learns who the person is: name, username and picture. Nothing about
//! their notes is sent, and signed out it makes no request at all. Tokens stay
//! inside this crate; the page only ever gets an `AccountStatus`.
mod account;
mod account_file;
mod answer_page;
mod config;
mod picture;
mod private_file;
mod renew;
mod secrets;
mod server;
mod sign_in;
mod status;
mod way_back;

pub use account::Account;
pub use config::Config;
pub use status::{AccountState, AccountStatus, Problem, SignedOut};
