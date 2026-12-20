use crate::history::{History, new_session_id};
use std::path::Path;

pub fn opening_history(work_dir: &Path, resume: Option<&str>, rewind_at: Option<&str>) -> Result<(History, bool), String> {
    let mut history = History::load_or_new(work_dir, resume);
    let resumed = resume == Some(history.session_id.as_str());
    let Some(turn_id) = rewind_at else { return Ok((history, resumed)) };
    if !resumed {
        return Err("Could not rewind: OpenRouter no longer has this conversation".into());
    }
    history.rewind_to(turn_id)?;
    history.session_id = new_session_id();
    history.save(work_dir)?;
    Ok((history, false))
}
