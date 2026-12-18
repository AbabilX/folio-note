use super::Context;

pub fn place_line(context: &Context, node_id: i64) -> String {
    let Ok(place) = context.store.node_place(node_id) else {
        return String::new();
    };
    let children = match place.children {
        1 => "1 child item".to_string(),
        count => format!("{count} child items"),
    };
    format!(
        " · path {} · depth {} of {} · {children}",
        place.path.join(" › "),
        place.depth,
        place.max_depth
    )
}
