use super::cli_args::allowed_tools;
use serde_json::json;
use std::path::{Path, PathBuf};

pub fn mcp_servers_json(mcp_path: &Path, data_dir: &Path, trust: bool) -> String {
    let mut server = json!({
        "command": mcp_path.to_string_lossy(),
        "args": ["--data-dir", data_dir.to_string_lossy()],
    });
    if trust {
        server["trust"] = json!(true);
    }
    json!({ "mcpServers": { "cairn": server } }).to_string()
}

pub fn gemini_policy(allow_writes: bool) -> String {
    let names: Vec<String> = allowed_tools(allow_writes).iter().map(|tool| format!("\"{tool}\"")).collect();
    format!(
        "[[rule]]\ntoolName = \"*\"\ndecision = \"deny\"\npriority = 1\ndenyMessage = \"Only Cairn note tools are allowed here.\"\n\n\
         [[rule]]\nmcpName = \"cairn\"\ntoolName = [{}]\ndecision = \"allow\"\npriority = 100\n",
        names.join(", ")
    )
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
    std::fs::write(path, text).map_err(|error| format!("cannot write {}: {error}", path.display()))?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        std::fs::set_permissions(path, std::fs::Permissions::from_mode(0o600)).map_err(|error| error.to_string())?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn mcp_json_points_at_the_data_dir() {
        let text = mcp_servers_json(Path::new("/bin/cairn-mcp"), Path::new("/data \"x\""), false);
        let parsed: serde_json::Value = serde_json::from_str(&text).unwrap();
        assert_eq!(parsed["mcpServers"]["cairn"]["command"], "/bin/cairn-mcp");
        assert_eq!(parsed["mcpServers"]["cairn"]["args"][1], "/data \"x\"");
        assert!(parsed["mcpServers"]["cairn"].get("trust").is_none());
    }

    #[test]
    fn gemini_settings_trust_only_cairn() {
        let parsed: serde_json::Value = serde_json::from_str(&mcp_servers_json(Path::new("/m"), Path::new("/d"), true)).unwrap();
        assert_eq!(parsed["mcpServers"]["cairn"]["trust"], true);
        assert_eq!(parsed["mcpServers"].as_object().unwrap().len(), 1);
    }

    #[test]
    fn policy_denies_everything_but_the_allowed_cairn_tools() {
        let read_only = gemini_policy(false);
        assert!(read_only.contains("toolName = \"*\"\ndecision = \"deny\""));
        assert!(read_only.contains("\"read_page\""));
        assert!(!read_only.contains("update_page"));
        assert!(gemini_policy(true).contains("\"update_page\""));
    }

    #[cfg(unix)]
    #[test]
    fn private_dir_is_owner_only() {
        use std::os::unix::fs::PermissionsExt;
        let dir = std::env::temp_dir().join(format!("cairn-private-test-{}", std::process::id()));
        private_dir(&dir).unwrap();
        let mode = std::fs::metadata(&dir).unwrap().permissions().mode() & 0o777;
        std::fs::remove_dir_all(&dir).unwrap();
        assert_eq!(mode, 0o700);
    }
}
