//! What one link holds: a page, or a folder with a few pages and files.
use crate::depth::read_json;
use crate::limits::{MAX_ALL_FILES, MAX_FOLDER_FILES, MAX_ITEMS};
use crate::page::{FileFacts, MISSING, PICTURE_ICON, SharePage, swapped_icon};
use crate::problem::Problem;
use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;

/// The same keys as in the shared document: `{"page": …}` or `{"folder": …}`.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Content {
    Page(SharePage),
    Folder(Folder),
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Folder {
    #[serde(default)]
    pub icon: String,
    pub items: Vec<Item>,
}

/// One thing that lies directly in a shared folder.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "lowercase")]
pub enum Item {
    Page {
        #[serde(default)]
        title: String,
        page: SharePage,
    },
    File {
        #[serde(default)]
        title: String,
        #[serde(default)]
        icon: String,
        /// The id of its file, or "missing".
        file: String,
    },
}

impl Content {
    /// The text that the web page hands over.
    pub fn from_text(text: &str) -> Result<Self, Problem> {
        let value = read_json(text.as_bytes()).map_err(|_| Problem::PageTooDeep)?.ok_or(Problem::InvalidDocument)?;
        let content: Self = serde_json::from_value(value).map_err(|_| Problem::InvalidDocument)?;
        if content.pages().all(SharePage::is_document) { Ok(content) } else { Err(Problem::InvalidDocument) }
    }

    /// The kind of node that this comes from and is saved as.
    pub(crate) fn node_kind(&self) -> &'static str {
        match self {
            Self::Page(_) => "page",
            Self::Folder(_) => "folder",
        }
    }

    pub(crate) fn pages(&self) -> Box<dyn Iterator<Item = &SharePage> + '_> {
        match self {
            Self::Page(page) => Box::new(std::iter::once(page)),
            Self::Folder(folder) => Box::new(folder.items.iter().filter_map(|item| match item {
                Item::Page { page, .. } => Some(page),
                Item::File { .. } => None,
            })),
        }
    }

    /// A folder holds 1 to 5 items.
    pub(crate) fn check_items(&self) -> Result<(), Problem> {
        match self {
            Self::Folder(folder) if folder.items.is_empty() => Err(Problem::FolderEmpty),
            Self::Folder(folder) if folder.items.len() > MAX_ITEMS => Err(Problem::TooManyItems),
            _ => Ok(()),
        }
    }

    /// How large all files may be together.
    pub(crate) fn files_limit(&self) -> u64 {
        match self {
            Self::Page(_) => MAX_ALL_FILES,
            Self::Folder(_) => MAX_FOLDER_FILES,
        }
    }

    pub(crate) fn too_large_together(&self) -> Problem {
        match self {
            Self::Page(_) => Problem::FilesTooLarge,
            Self::Folder(_) => Problem::FolderTooLarge,
        }
    }

    /// Every file of every item and icon, each one once.
    pub fn file_ids(&self) -> BTreeSet<String> {
        let mut ids: BTreeSet<String> = self.pages().flat_map(SharePage::file_ids).collect();
        if let Self::Folder(folder) = self {
            ids.extend(folder.icon.strip_prefix(PICTURE_ICON).map(str::to_string));
            for item in &folder.items {
                if let Item::File { icon, file, .. } = item {
                    ids.extend(icon.strip_prefix(PICTURE_ICON).map(str::to_string));
                    ids.extend((file != MISSING).then(|| file.clone()));
                }
            }
        }
        ids
    }

    /// Puts other files in the place of the ones named now.
    pub(crate) fn swap_files(&mut self, find: impl Fn(&str) -> Option<FileFacts>) {
        let folder = match self {
            Self::Page(page) => return page.swap_files(find),
            Self::Folder(folder) => folder,
        };
        folder.icon = swapped_icon(&folder.icon, &find);
        for item in &mut folder.items {
            match item {
                Item::Page { page, .. } => page.swap_files(&find),
                Item::File { icon, file, .. } => {
                    *icon = swapped_icon(icon, &find);
                    let found = (file != MISSING).then(|| find(file)).flatten();
                    *file = found.map_or_else(|| MISSING.to_string(), |found| found.id);
                }
            }
        }
    }
}
