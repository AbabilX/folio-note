use super::agent_search::Candidate;
use super::agent_search_rows::Rows;
use super::match_query::match_expression;
use super::{Result, Store};
use std::collections::HashSet;

fn holds_ignoring_case(text: &str, needle: &str) -> bool {
    text.to_lowercase().contains(&needle.to_lowercase())
}

fn page_text(content: &str) -> String {
    let doc = serde_json::from_str(content);
    doc.map(|doc| folio_markdown::doc_to_text(&doc)).unwrap_or_default()
}

impl Store {
    fn ranked_ids(&self, text: &str, space_id: Option<i64>) -> Result<Vec<i64>> {
        let Some(expression) = match_expression(text) else {
            return Ok(Vec::new());
        };
        let pages = self.scored_pages(&expression, space_id)?;
        let mut ids: Vec<i64> = pages.into_iter().map(|(id, _)| id).collect();
        if !ids.is_empty() {
            let others = self.search_folder_and_file_titles(text, space_id)?;
            ids.extend(others.iter().map(|node| node.id));
        }
        Ok(ids)
    }

    fn substring_ids(&self, text: &str, space_id: Option<i64>) -> Result<Vec<i64>> {
        let found = self.search_nodes(text, space_id)?.into_iter().filter(|candidate| {
            holds_ignoring_case(&candidate.node.title, text) || holds_ignoring_case(&page_text(&candidate.content), text)
        });
        Ok(found.map(|candidate| candidate.node.id).collect())
    }

    pub(super) fn strict_candidates(&self, text: &str, space_id: Option<i64>, rows: &Rows) -> Result<Vec<Candidate>> {
        if text.is_empty() {
            return Ok(Vec::new());
        }
        let mut ids = self.ranked_ids(text, space_id)?;
        let found_pages = !ids.is_empty();
        if !found_pages {
            ids = self.substring_ids(text, space_id)?;
        }
        let by_value = rows.iter().filter(|(_, row)| row.has_every_term(text) || (!found_pages && row.holds_phrase(text)));
        ids.extend(by_value.map(|(id, _)| *id));
        let mut seen = HashSet::new();
        ids.retain(|id| seen.insert(*id));
        Ok(ids.into_iter().map(|id| Candidate { id, partial: false }).collect())
    }
}
