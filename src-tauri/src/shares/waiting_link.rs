use super::hold;
use crate::background;
use folio_share::code_from_deep_link;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, Url};
use tauri_plugin_deep_link::DeepLinkExt;

const ARRIVED_EVENT: &str = "folio://shared-link";

/// The code of a link that was opened from outside. It waits here until the app
/// is unlocked and set up, also when the link started the app.
#[derive(Default)]
pub struct WaitingLink(Mutex<Option<String>>);

impl WaitingLink {
    pub fn take(&self) -> Option<String> {
        hold(&self.0).take()
    }
}

pub fn listen(app: &AppHandle) {
    let started_with = app.deep_link().get_current().ok().flatten().unwrap_or_default();
    receive(app, &started_with);
    let handle = app.clone();
    app.deep_link().on_open_url(move |event| receive(&handle, &event.urls()));
}

fn receive(app: &AppHandle, links: &[Url]) {
    let Some(code) = links.iter().find_map(|link| code_from_deep_link(link.as_str())) else { return };
    *hold(&app.state::<WaitingLink>().0) = Some(code);
    background::show_main(app);
    let _ = app.emit(ARRIVED_EVENT, ());
}
