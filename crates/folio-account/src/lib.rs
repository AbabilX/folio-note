//! Folio Note's optional sign-in with an AbabilX account.
//!
//! It only learns who the person is: name, username and picture. Nothing about
//! their notes is sent, and signed out it makes no request at all. Tokens stay
//! in Rust; the page only ever gets an `AccountStatus`. `folio-share` borrows a
//! token for one request at a time, when the person shares a page.
//!
//! The parts every browser sign-in needs (one-time secrets, the way back, private
//! files) are public, so the ChatGPT sign-in uses the same ones.
mod account;
mod account_file;
mod answer;
mod answer_page;
mod config;
mod picture;
pub mod private_file;
mod renew;
mod secrets;
mod server;
mod share_addresses;
mod sign_in;
mod status;
mod way_back;

pub use account::Account;
pub use answer::{Answer, Repeated, Returned};
pub use answer_page::Page;
pub use config::Config;
pub use secrets::{Secrets, random_text};
pub use server::ServerError;
pub use share_addresses::ShareAddresses;
pub use sign_in::Waiting;
pub use status::{AccountState, AccountStatus, Problem, SignedOut};
pub use way_back::{Browser, WayBack};
