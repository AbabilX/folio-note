use folio_agent_protocol::{ACCESS_MODES, AccessMode, AgentOption, OptionCategory, SessionInfo};

pub fn mode_of_agent_value(id: &str, name: &str) -> Option<AccessMode> {
    let simple = |text: &str| text.to_ascii_lowercase().replace(['-', '_', ' '], "");
    [simple(id), simple(name)].iter().find_map(|text| match text.as_str() {
        "auto" => Some(AccessMode::Auto),
        "default" | "ask" | "manual" => Some(AccessMode::Manual),
        "acceptedits" | "autoedit" => Some(AccessMode::AcceptEdits),
        "plan" => Some(AccessMode::Plan),
        "bypasspermissions" | "bypass" | "yolo" => Some(AccessMode::Bypass),
        _ => None,
    })
}

pub fn mode_option(session: &SessionInfo) -> Option<&AgentOption> {
    session.options.iter().find(|option| option.category == OptionCategory::Mode)
}

pub fn agent_value_for(session: &SessionInfo, mode: AccessMode) -> Option<(String, String)> {
    let option = mode_option(session)?;
    let value = option.values.iter().find(|value| mode_of_agent_value(&value.id, &value.name) == Some(mode))?;
    Some((option.id.clone(), value.id.clone()))
}

pub fn agent_current_mode(session: &SessionInfo) -> Option<AccessMode> {
    let option = mode_option(session)?;
    let current = option.values.iter().find(|value| value.id == option.current)?;
    mode_of_agent_value(&current.id, &current.name).filter(|mode| *mode != AccessMode::Bypass)
}

pub fn supported_modes(session: &SessionInfo) -> Vec<AccessMode> {
    if mode_option(session).is_none() {
        return ACCESS_MODES.to_vec();
    }
    ACCESS_MODES.into_iter().filter(|mode| *mode == AccessMode::Manual || agent_value_for(session, *mode).is_some()).collect()
}

pub fn refresh(session: &mut SessionInfo, mode: AccessMode) {
    session.access_modes = supported_modes(session);
    session.access_mode = mode;
}

#[cfg(test)]
mod tests {
    use super::*;
    use folio_agent_protocol::OptionValue;

    fn session_with_modes(values: &[(&str, &str)], current: &str) -> SessionInfo {
        let values = values.iter().map(|(id, name)| OptionValue { id: id.to_string(), name: name.to_string(), description: String::new() }).collect();
        let option = AgentOption { id: "mode".into(), name: "Mode".into(), category: OptionCategory::Mode, current: current.into(), values, ..AgentOption::default() };
        SessionInfo { options: vec![option], ..SessionInfo::default() }
    }

    #[test]
    fn antigravity_modes_map_by_id() {
        let session = session_with_modes(&[("default", "Default"), ("accept-edits", "Accept edits"), ("auto", "Auto"), ("plan", "Plan")], "plan");
        assert_eq!(supported_modes(&session), [AccessMode::Auto, AccessMode::Manual, AccessMode::AcceptEdits, AccessMode::Plan]);
        assert_eq!(agent_value_for(&session, AccessMode::AcceptEdits), Some(("mode".into(), "accept-edits".into())));
        assert_eq!(agent_value_for(&session, AccessMode::Bypass), None);
        assert_eq!(agent_current_mode(&session), Some(AccessMode::Plan));
    }

    #[test]
    fn folio_never_follows_an_agent_into_bypass() {
        let session = session_with_modes(&[("default", "Default"), ("yolo", "YOLO")], "yolo");
        assert_eq!(agent_current_mode(&session), None);
        assert_eq!(agent_value_for(&session, AccessMode::Bypass), Some(("mode".into(), "yolo".into())));
    }

    #[test]
    fn names_match_when_ids_do_not() {
        assert_eq!(mode_of_agent_value("m3", "Bypass Permissions"), Some(AccessMode::Bypass));
        assert_eq!(mode_of_agent_value("yolo", ""), Some(AccessMode::Bypass));
        assert_eq!(mode_of_agent_value("acceptEdits", ""), Some(AccessMode::AcceptEdits));
        assert_eq!(mode_of_agent_value("x", "Architect"), None);
    }

    #[test]
    fn an_agent_without_modes_gets_every_mode_from_folio() {
        let mut session = SessionInfo::default();
        refresh(&mut session, AccessMode::Bypass);
        assert_eq!(session.access_modes.len(), 5);
        assert_eq!(session.access_mode, AccessMode::Bypass);
    }
}
