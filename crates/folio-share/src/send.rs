use crate::api::{Api, LinkAnswer};
use crate::code::is_code;
use crate::content::Content;
use crate::document::{Places, packed};
use crate::meter::Meter;
use crate::problem::Problem;
use crate::shared_file::{SharedFile, local_files, lock, prepare};
use crate::time::millis_of;
use crate::upload::upload_all;
use folio_account::{Account, AccountState};
use folio_store::{PageShare, Store, now_millis};
use serde::Serialize;
use std::collections::BTreeMap;
use std::path::Path;
use std::sync::Mutex;

pub const DAYS: [u8; 2] = [7, 15];

/// The link of a page or folder, as the app shows it. Times are milliseconds since 1970.
#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct LiveLink {
    pub url: String,
    pub days: i64,
    pub updated_at: i64,
    pub expires_at: i64,
}

impl From<&PageShare> for LiveLink {
    fn from(share: &PageShare) -> Self {
        Self { url: Api::link(&share.code), days: share.days, updated_at: share.updated_at, expires_at: share.expires_at }
    }
}

/// Everything a person can do with the link of their own page.
pub struct Sharing<'a> {
    pub api: &'a Api,
    pub account: &'a Account,
    pub store: &'a Mutex<Store>,
    pub files_dir: &'a Path,
}

impl Sharing<'_> {
    pub fn link(&self, page_id: i64) -> Result<Option<LiveLink>, Problem> {
        Ok(self.saved(page_id)?.as_ref().map(LiveLink::from))
    }

    /// Sends a page or folder. With days it makes a link; without, it gives the
    /// link its newest text and leaves the end date alone. `page_id` is the node.
    pub fn send(&self, page_id: i64, title: &str, content: &Content, days: Option<u8>, meter: &Meter) -> Result<LiveLink, Problem> {
        check_days(days)?;
        content.check_items()?;
        self.check_signed_in()?;
        self.check_page(page_id, content)?;
        let old = self.saved(page_id)?;
        if old.is_none() && days.is_none() {
            return Err(Problem::NotFound);
        }
        let code = old.as_ref().map(|share| share.code.as_str());
        let files = prepare(local_files(self.store, self.files_dir, &content.file_ids())?, content, meter)?;
        // A page too large for a link is found out before any file is sent.
        let about = packed(title, content, &files, &Places::new())?.len() as u64;
        // Two originals can be the same file once their hidden data is gone.
        let different: BTreeMap<&str, &SharedFile> = files.iter().map(|file| (file.sha256.as_str(), file)).collect();
        let different: Vec<&SharedFile> = different.into_values().collect();
        meter.expect(different.iter().map(|file| file.size).sum::<u64>() + about);
        let places = upload_all(self.api, self.account, code, &different, meter).map_err(|problem| self.after(page_id, old.as_ref(), problem))?;
        let document = packed(title, content, &files, &places)?;
        if meter.is_cancelled() {
            return Err(Problem::Cancelled);
        }
        self.check_page(page_id, content)?;
        let uploaded = meter.done();
        meter.expect(uploaded + document.len() as u64);
        let answer = self.api.send_document(self.account, code, days, &document, meter).map_err(|problem| self.after(page_id, old.as_ref(), problem))?;
        self.remember(page_id, old.as_ref(), days, answer)
    }

    pub fn set_days(&self, page_id: i64, days: u8) -> Result<LiveLink, Problem> {
        check_days(Some(days))?;
        self.check_signed_in()?;
        let old = self.saved(page_id)?.ok_or(Problem::NotFound)?;
        let answer = self.api.set_days(self.account, &old.code, days).map_err(|problem| self.after(page_id, Some(&old), problem))?;
        self.remember(page_id, Some(&old), Some(days), answer)
    }

    pub fn turn_off(&self, page_id: i64) -> Result<(), Problem> {
        let Some(old) = self.saved(page_id)? else { return Ok(()) };
        self.check_signed_in()?;
        match self.api.turn_off(self.account, &old.code).map_err(|problem| self.after(page_id, Some(&old), problem)) {
            Ok(()) => lock(self.store)?.forget_page_share(page_id).map_err(|_| Problem::NotSaved),
            // It is off already.
            Err(Problem::NotFound) => Ok(()),
            Err(problem) => Err(problem),
        }
    }

    fn saved(&self, page_id: i64) -> Result<Option<PageShare>, Problem> {
        let share = lock(self.store)?.page_share(page_id, now_millis()).map_err(|_| Problem::Busy)?;
        Ok(share.filter(|share| is_code(&share.code)))
    }

    fn check_signed_in(&self) -> Result<(), Problem> {
        match self.account.status().state {
            AccountState::SignedIn => Ok(()),
            AccountState::Ended => Err(Problem::SignInEnded),
            AccountState::SignedOut => Err(Problem::SignedOut),
        }
    }

    /// The node must still be there, and be of the kind that is sent.
    fn check_page(&self, page_id: i64, content: &Content) -> Result<(), Problem> {
        let node = lock(self.store)?.get_node(page_id).map_err(|_| Problem::PageGone)?;
        if node.kind == content.node_kind() { Ok(()) } else { Err(Problem::PageGone) }
    }

    /// Only `not_found` ends a link here. When another account is signed in
    /// now, the link may well be on, so it is kept.
    fn after(&self, page_id: i64, old: Option<&PageShare>, problem: Problem) -> Problem {
        let Some(old) = old.filter(|_| problem == Problem::NotFound) else { return problem };
        if old.owner != self.account.status().username {
            return Problem::OtherAccount;
        }
        if let Ok(store) = lock(self.store) {
            let _ = store.forget_page_share(page_id);
        }
        problem
    }

    fn remember(&self, page_id: i64, old: Option<&PageShare>, days: Option<u8>, answer: LinkAnswer) -> Result<LiveLink, Problem> {
        if !is_code(&answer.code) {
            return Err(Problem::ServerError);
        }
        let days = days.map(i64::from).or(old.map(|share| share.days)).unwrap_or(i64::from(DAYS[0]));
        let saved = self.save(page_id, days, &answer);
        // A new link that nobody would remember is turned off again.
        if saved.is_err() && old.is_none() {
            let _ = self.api.turn_off(self.account, &answer.code);
        }
        saved
    }

    fn save(&self, page_id: i64, days: i64, answer: &LinkAnswer) -> Result<LiveLink, Problem> {
        let updated_at = millis_of(&answer.updated_at).ok_or(Problem::ServerError)?;
        let expires_at = millis_of(&answer.expires_at).ok_or(Problem::ServerError)?;
        let share = PageShare { code: answer.code.clone(), version: answer.version, days, updated_at, expires_at, owner: self.account.status().username };
        lock(self.store)?.save_page_share(page_id, &share).map_err(|_| Problem::NotSaved)?;
        Ok(LiveLink::from(&share))
    }
}

fn check_days(days: Option<u8>) -> Result<(), Problem> {
    if days.is_none_or(|days| DAYS.contains(&days)) { Ok(()) } else { Err(Problem::InvalidDays) }
}
