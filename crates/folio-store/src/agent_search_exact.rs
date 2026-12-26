use super::agent_search::Candidate;
use super::agent_search_rows::Rows;
use super::agent_search_words::{Word, has_whole_word};
use super::match_query::quoted;
use super::{Result, Store, name_key};
use std::cmp::Reverse;
use std::collections::{HashMap, HashSet};

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, PartialOrd, Ord)]
pub(super) struct Exact {
    numbers: usize,
    title_words: usize,
}

pub(super) type Exactness = HashMap<i64, Exact>;

fn has_number(term: &str) -> bool {
    term.chars().any(char::is_numeric)
}

pub(super) fn exact_first(found: &mut [Candidate], exactness: &Exactness) {
    found.sort_by_key(|candidate| Reverse(exactness.get(&candidate.id).copied().unwrap_or_default()));
}

impl Store {
    fn exact_page_ids(&self, expression: &str, space_id: Option<i64>) -> Result<HashSet<i64>> {
        Ok(self.scored_pages(expression, space_id)?.into_iter().map(|(id, _)| id).collect())
    }

    pub(super) fn exactness(&self, words: &[Word], space_id: Option<i64>, rows: &Rows) -> Result<Exactness> {
        let mut exactness = Exactness::new();
        let titles = self.other_titles(space_id)?;
        for term in words.iter().filter_map(|word| word.forms.first()) {
            let key = name_key(term);
            let mut in_title = self.exact_page_ids(&format!("title : {}", quoted(term)), space_id)?;
            in_title.extend(titles.iter().filter(|(_, title)| has_whole_word(title, &key)).map(|(id, _)| *id));
            if has_number(term) {
                let mut anywhere = self.exact_page_ids(&quoted(term), space_id)?;
                anywhere.extend(&in_title);
                anywhere.extend(rows.iter().filter(|(_, row)| row.has_whole_value_word(&key)).map(|(id, _)| *id));
                anywhere.into_iter().for_each(|id| exactness.entry(id).or_default().numbers += 1);
            }
            in_title.into_iter().for_each(|id| exactness.entry(id).or_default().title_words += 1);
        }
        Ok(exactness)
    }
}
