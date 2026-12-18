use folio_store::old_data::{copy_old_data, old_data_dir_beside};
use std::path::PathBuf;

const APP_ID: &str = "com.lazyhumans.folionote";

pub fn resolve(args: &[String]) -> Result<PathBuf, String> {
    let env_value = std::env::var("FOLIO_DATA_DIR").ok().or_else(|| std::env::var("CAIRN_DATA_DIR").ok());
    let dir = match chosen_dir(args, env_value)? {
        Some(dir) => dir,
        None => default_dir_with_old_notes()?,
    };
    std::fs::create_dir_all(dir.join("files"))
        .map_err(|e| format!("cannot create {}: {e}", dir.display()))?;
    Ok(dir)
}

pub fn chosen_dir(args: &[String], env_value: Option<String>) -> Result<Option<PathBuf>, String> {
    if let Some(position) = args.iter().position(|arg| arg == "--data-dir") {
        let value = args.get(position + 1).ok_or("--data-dir needs a folder path")?;
        return Ok(Some(PathBuf::from(value)));
    }
    if let Some(value) = args.iter().find_map(|arg| arg.strip_prefix("--data-dir=")) {
        return Ok(Some(PathBuf::from(value)));
    }
    Ok(env_value.filter(|value| !value.trim().is_empty()).map(PathBuf::from))
}

fn default_dir_with_old_notes() -> Result<PathBuf, String> {
    let dir = app_dir()?;
    if let Some(old_dir) = old_data_dir_beside(&dir) {
        copy_old_data(&old_dir, &dir)?;
    }
    Ok(dir)
}

fn app_dir() -> Result<PathBuf, String> {
    base_dir()
        .map(|base| base.join(APP_ID))
        .ok_or_else(|| "cannot find the Folio Note data folder; pass --data-dir <path>".to_string())
}

fn env_path(name: &str) -> Option<PathBuf> {
    std::env::var_os(name)
        .filter(|value| !value.is_empty())
        .map(PathBuf::from)
}

fn base_dir() -> Option<PathBuf> {
    if cfg!(target_os = "macos") {
        return env_path("HOME").map(|home| home.join("Library/Application Support"));
    }
    if cfg!(target_os = "windows") {
        return env_path("APPDATA");
    }
    env_path("XDG_DATA_HOME").or_else(|| env_path("HOME").map(|home| home.join(".local/share")))
}

#[cfg(test)]
mod tests {
    use super::chosen_dir;
    use std::path::PathBuf;

    fn args(list: &[&str]) -> Vec<String> {
        list.iter().map(|arg| arg.to_string()).collect()
    }

    #[test]
    fn argument_wins_over_env() {
        let found = chosen_dir(&args(&["--data-dir", "/a"]), Some("/b".into())).unwrap();
        assert_eq!(found, Some(PathBuf::from("/a")));
    }

    #[test]
    fn equals_form_works() {
        let found = chosen_dir(&args(&["--data-dir=/a"]), None).unwrap();
        assert_eq!(found, Some(PathBuf::from("/a")));
    }

    #[test]
    fn env_is_used_when_no_argument() {
        assert_eq!(chosen_dir(&[], Some("/b".into())).unwrap(), Some(PathBuf::from("/b")));
        assert_eq!(chosen_dir(&[], Some(" ".into())).unwrap(), None);
        assert_eq!(chosen_dir(&[], None).unwrap(), None);
    }

    #[test]
    fn missing_value_is_an_error() {
        assert!(chosen_dir(&args(&["--data-dir"]), None).is_err());
    }
}
