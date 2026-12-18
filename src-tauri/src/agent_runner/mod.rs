mod cli_args;
pub mod commands;
mod config_files;
pub mod detect;
mod events;
pub mod mcp_path;
mod parse_claude;
mod parse_gemini;
mod prepare;
pub mod run;
mod system_prompt;
mod threads;
#[cfg(test)]
mod e2e_tests;
