use super::{Context, args};
use serde_json::Value;

pub fn create_space(context: &Context, arguments: &Value) -> Result<String, String> {
    let name = args::text(arguments, "name")?;
    let icon = args::optional_text(arguments, "icon")?.unwrap_or("");
    let space = context.store.add_space(name, icon)?;
    Ok(format!("Created space {} \"{}\". Use {} as space_id in create_page and create_folder.", space.id, space.name, space.id))
}

pub fn rename_space(context: &Context, arguments: &Value) -> Result<String, String> {
    let space_id = args::id(arguments, "space_id")?;
    let name = args::text(arguments, "name")?;
    let icon = args::optional_text(arguments, "icon")?;
    let space = context.store.rename_space(space_id, name, icon)?;
    Ok(format!("Space {} is now \"{}\".", space.id, space.name))
}
