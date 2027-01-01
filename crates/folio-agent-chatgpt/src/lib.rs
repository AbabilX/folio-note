//! The ChatGPT agent: the person's own ChatGPT plan, through OpenAI's official
//! "Sign in with ChatGPT" for open-source apps.
//!
//! The turn loop, the tools and the permissions are the shared ones of
//! `folio-agent-openrouter`. Only the sign-in, the request, the stream and the
//! words for errors are here. Tokens never leave this crate except to OpenAI.
mod account_file;
mod addresses;
mod agent;
mod auth_server;
mod chatgpt;
mod http;
mod id_token;
mod live_token;
mod models;
mod provider;
mod request;
mod sign_in;
mod status;
mod stream;
mod trouble;
mod web_search;

pub use account_file::CHATGPT_FILE;
pub use addresses::Addresses;
pub use agent::{AGENT_ID, ChatGptConfig, start_chatgpt};
pub use chatgpt::ChatGpt;
pub use models::Model;
pub use request::request_body;
pub use status::{Problem, SignInState, SignedOut, Status};
pub use stream::ReplyStream;
pub use trouble::Trouble;
pub use web_search::WEB_SEARCH_PROMPT;
