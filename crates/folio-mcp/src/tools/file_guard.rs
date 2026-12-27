use std::path::Path;

/// Where Folio Note keeps the keys of AI services, one file each.
const SECRET_FOLDER: &str = "agent-secrets";
const SECRET_NAMES: [&str; 11] = ["openrouter.json", "chatgpt.json", "partial-chatgpt.json", "id_rsa", "id_dsa", "id_ecdsa", "id_ed25519", "credentials", "known_hosts", "authorized_keys", "keychain"];
const SECRET_ENDINGS: [&str; 9] = [".pem", ".key", ".p12", ".pfx", ".kdbx", ".keychain-db", ".gpg", ".asc", ".ppk"];

fn is_private_folder(part: &str) -> bool {
    let hidden = part.starts_with('.') && part != "." && part != "..";
    hidden || part.eq_ignore_ascii_case(SECRET_FOLDER)
}

fn looks_secret(name: &str) -> bool {
    let name = name.to_lowercase();
    SECRET_NAMES.iter().any(|secret| name.starts_with(secret)) || SECRET_ENDINGS.iter().any(|ending| name.ends_with(ending))
}

pub fn refuse_private_file(path: &Path) -> Result<(), String> {
    let real_path = path.canonicalize().map_err(|_| format!("no file at {}", path.display()))?;
    for checked in [path, real_path.as_path()] {
        let private = checked.iter().any(|part| is_private_folder(&part.to_string_lossy()))
            || checked.file_name().is_some_and(|name| looks_secret(&name.to_string_lossy()));
        if private {
            return Err(format!(
                "{} looks private (hidden folder, key or credentials file), so it was not attached",
                path.display()
            ));
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::{is_private_folder, looks_secret};

    #[test]
    fn spots_private_folders_and_secret_names() {
        assert!(is_private_folder(".ssh"));
        assert!(is_private_folder("Agent-Secrets"));
        assert!(!is_private_folder(".."));
        assert!(!is_private_folder("agent-threads"));
        assert!(looks_secret("OpenRouter.json.partial"));
        assert!(looks_secret("id_rsa.pub"));
        assert!(looks_secret("Server.PEM"));
        assert!(!looks_secret("report.pdf"));
    }
}
