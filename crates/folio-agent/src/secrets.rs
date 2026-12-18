use std::path::{Path, PathBuf};

pub fn is_secret_name(name: &str) -> bool {
    !name.is_empty() && name.len() <= 64 && name.chars().all(|c| c.is_ascii_uppercase() || c.is_ascii_digit() || c == '_')
}

fn secret_file(dir: &Path, name: &str) -> Result<PathBuf, String> {
    if !is_secret_name(name) {
        return Err("That key name is not valid".into());
    }
    Ok(dir.join(format!("env.{name}")))
}

pub fn save_secret(dir: &Path, name: &str, value: &str) -> Result<(), String> {
    let value = value.trim();
    if value.is_empty() || value.len() > 4096 || value.contains(['\n', '\r', '\0']) {
        return Err("Paste the key on one line".into());
    }
    private_dir(dir)?;
    write_private_file(&secret_file(dir, name)?, value)
}

pub fn clear_secret(dir: &Path, name: &str) -> Result<(), String> {
    let file = secret_file(dir, name)?;
    if file.exists() {
        std::fs::remove_file(file).map_err(|error| error.to_string())?;
    }
    Ok(())
}

pub fn load_secret(dir: &Path, name: &str) -> Option<String> {
    let text = std::fs::read_to_string(secret_file(dir, name).ok()?).ok()?;
    Some(text.trim().to_string()).filter(|value| !value.is_empty())
}

pub fn is_secret_set(dir: &Path, name: &str) -> bool {
    load_secret(dir, name).is_some() || std::env::var_os(name).is_some_and(|value| !value.is_empty())
}

pub fn secret_env(dir: &Path, names: &[&str]) -> Vec<(String, String)> {
    names.iter().filter_map(|name| Some((name.to_string(), load_secret(dir, name)?))).collect()
}

pub fn private_dir(path: &Path) -> Result<PathBuf, String> {
    std::fs::create_dir_all(path).map_err(|error| format!("cannot create {}: {error}", path.display()))?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        std::fs::set_permissions(path, std::fs::Permissions::from_mode(0o700)).map_err(|error| error.to_string())?;
    }
    Ok(path.to_path_buf())
}

pub fn write_private_file(path: &Path, text: &str) -> Result<(), String> {
    let partial = path.with_extension("partial");
    std::fs::write(&partial, text).map_err(|error| format!("cannot write {}: {error}", path.display()))?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        std::fs::set_permissions(&partial, std::fs::Permissions::from_mode(0o600)).map_err(|error| error.to_string())?;
    }
    std::fs::rename(&partial, path).map_err(|error| error.to_string())
}
