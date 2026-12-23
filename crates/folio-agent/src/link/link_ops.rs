use super::desktop_link;
use super::link_record::{LinkEntry, load_record, rules_file_still_used, save_record};
use super::link_status::{AgentLink, LinkContext, link_status};
use super::rules_block::{with_folio_block, without_folio_block};
use super::run_cli::run_cli;
use super::safe_write::{keep_backup, real_path, write_atomic};
use super::targets::{LinkKind, LinkTarget, find_link_target};
use std::path::Path;

fn known_target(id: &str) -> Result<&'static LinkTarget, String> {
    find_link_target(id).ok_or_else(|| format!("Folio Note cannot connect to {id}"))
}

fn run(context: &LinkContext, program: &Path, args: &[String]) -> Result<String, String> {
    run_cli(program, args, &context.child_env(), context.timeout)
}

fn server_was_missing(error: &str) -> bool {
    let error = error.to_lowercase();
    ["not found", "no mcp server", "does not exist"].iter().any(|words| error.contains(words))
}

fn register_server(context: &LinkContext, target: &LinkTarget, program: &Path) -> Result<(), String> {
    let add = target.add_args(&context.mcp_path);
    match run(context, program, &add) {
        Ok(_) => Ok(()),
        Err(error) if error.to_lowercase().contains("already exists") => {
            run(context, program, &target.remove_args())?;
            run(context, program, &add).map(|_| ())
        }
        Err(error) => Err(error),
    }
}

fn change_rules_file(file: &Path, change: fn(&str) -> String) -> Result<(), String> {
    let file = real_path(file);
    let current = match std::fs::read_to_string(&file) {
        Ok(text) => text,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => String::new(),
        Err(error) => return Err(format!("cannot read {}: {error}", file.display())),
    };
    let next = change(&current);
    if next == current {
        return Ok(());
    }
    keep_backup(&file)?;
    write_atomic(&file, &next)
}

pub fn connect_agent(context: &LinkContext, id: &str) -> Result<AgentLink, String> {
    let target = known_target(id)?;
    if target.kind == LinkKind::JsonConfig {
        desktop_link::connect(context)?;
        return Ok(link_status(context, target));
    }
    let program = context.find(target).ok_or_else(|| format!("{} is not installed on this computer", target.name))?;
    register_server(context, target, &program)?;
    let rules_file = target.rules_file(&context.home);
    if let Some(file) = &rules_file {
        if let Err(error) = change_rules_file(file, with_folio_block) {
            let _ = run(context, &program, &target.remove_args());
            return Err(error);
        }
    }
    let mut record = load_record(&context.record_file);
    record.insert(target.id.into(), LinkEntry { mcp_path: context.mcp_path.clone(), rules_file });
    save_record(&context.record_file, &record)?;
    Ok(link_status(context, target))
}

pub fn disconnect_agent(context: &LinkContext, id: &str) -> Result<AgentLink, String> {
    let target = known_target(id)?;
    if target.kind == LinkKind::JsonConfig {
        desktop_link::disconnect(context)?;
        return Ok(link_status(context, target));
    }
    if let Some(program) = context.find(target) {
        match run(context, &program, &target.remove_args()) {
            Err(error) if !server_was_missing(&error) => return Err(error),
            _ => {}
        }
    }
    let mut record = load_record(&context.record_file);
    let entry = record.remove(target.id);
    let rules_file = entry.and_then(|entry| entry.rules_file).or_else(|| target.rules_file(&context.home));
    if let Some(file) = rules_file.filter(|file| !rules_file_still_used(&record, file)) {
        change_rules_file(&file, without_folio_block)?;
    }
    save_record(&context.record_file, &record)?;
    Ok(link_status(context, target))
}
