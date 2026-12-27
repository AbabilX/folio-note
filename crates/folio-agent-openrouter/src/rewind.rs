use crate::history::{History, new_session_id};
use crate::provider::Provider;
use std::path::Path;

pub fn opening_history(provider: &dyn Provider, file: &Path, resume: Option<&str>, rewind_at: Option<&str>) -> Result<(History, bool), String> {
    let mut history = History::load(file, provider.session_prefix(), resume);
    let resumed = resume == Some(history.session_id.as_str());
    let Some(turn_id) = rewind_at else { return Ok((history, resumed)) };
    if !resumed {
        return Err(format!("Could not rewind: {} no longer has this conversation", provider.name()));
    }
    history.rewind_to(turn_id)?;
    history.session_id = new_session_id(provider.session_prefix());
    history.save_to(file)?;
    Ok((history, false))
}
