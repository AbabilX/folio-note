use super::web_link_rule::checked_web_link;

#[tauri::command]
pub fn open_web_link(link: String) -> Result<(), String> {
    let link = checked_web_link(&link).ok_or("only http and https links can be opened")?;
    tauri_plugin_opener::open_url(link, None::<&str>).map_err(|error| error.to_string())
}
