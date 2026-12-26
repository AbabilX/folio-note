use super::agent_search::{AgentHit, Candidate};
use super::agent_search_exact::{Exact, Exactness};
use super::agent_search_rows::Rows;
use super::agent_search_words::{Word, starts_a_word};
use super::match_query::{match_expression, quoted};
use super::{Result, Store, db_err, name_key};
use std::collections::HashMap;

#[derive(Default)]
struct Score {
    words: usize,
    exact: Exact,
    bm25: f64,
}

fn prefix_of(word: &Word) -> String {
    let forms: Vec<String> = word.forms.iter().map(|form| format!("{}*", quoted(form))).collect();
    forms.join(" OR ")
}

fn any_of(words: &[Word]) -> String {
    let groups: Vec<String> = words.iter().map(prefix_of).collect();
    groups.join(" OR ")
}

fn title_has(title_key: &str, word: &Word) -> bool {
    word.forms.iter().any(|form| starts_a_word(title_key, &name_key(form)))
}

impl Store {
    pub(super) fn other_titles(&self, space_id: Option<i64>) -> Result<Vec<(i64, String)>> {
        let sql = "SELECT id, title FROM nodes WHERE kind != 'page' AND trashed_at IS NULL AND (?1 IS NULL OR space_id = ?1)";
        let mut statement = self.conn.prepare_cached(sql).map_err(db_err)?;
        let rows = statement.query_map([space_id], |row| Ok((row.get(0)?, row.get(1)?))).map_err(db_err)?;
        let titles = rows.collect::<rusqlite::Result<Vec<(i64, String)>>>().map_err(db_err)?;
        Ok(titles.into_iter().map(|(id, title)| (id, name_key(&title))).collect())
    }

    fn word_scores(&self, words: &[Word], space_id: Option<i64>, rows: &Rows) -> Result<HashMap<i64, Score>> {
        let titles = self.other_titles(space_id)?;
        let mut matched: HashMap<i64, Vec<bool>> = HashMap::new();
        for (index, word) in words.iter().enumerate() {
            let pages = self.scored_pages(&prefix_of(word), space_id)?.into_iter().map(|(id, _)| id);
            let in_titles = titles.iter().filter(|(_, title)| title_has(title, word)).map(|(id, _)| *id);
            let in_rows = rows.iter().filter(|(_, row)| row.has_word(word)).map(|(id, _)| *id);
            for id in pages.chain(in_titles).chain(in_rows) {
                matched.entry(id).or_insert_with(|| vec![false; words.len()])[index] = true;
            }
        }
        let count = |hits: Vec<bool>| Score { words: hits.into_iter().filter(|hit| *hit).count(), ..Score::default() };
        Ok(matched.into_iter().map(|(id, hits)| (id, count(hits))).collect())
    }

    pub(super) fn any_word_candidates(&self, words: &[Word], space_id: Option<i64>, rows: &Rows, exactness: &Exactness) -> Result<Vec<Candidate>> {
        if words.is_empty() {
            return Ok(Vec::new());
        }
        let mut scores = self.word_scores(words, space_id, rows)?;
        for (id, bm25) in self.scored_pages(&any_of(words), space_id)? {
            scores.entry(id).or_default().bm25 = bm25;
        }
        for (id, score) in &mut scores {
            score.exact = exactness.get(id).copied().unwrap_or_default();
        }
        let mut ranked: Vec<(i64, Score)> = scores.into_iter().collect();
        ranked.sort_by(|(left_id, left), (right_id, right)| {
            let by_words = right.words.cmp(&left.words).then(right.exact.cmp(&left.exact));
            by_words.then(left.bm25.total_cmp(&right.bm25)).then(left_id.cmp(right_id))
        });
        Ok(ranked.into_iter().map(|(id, _)| Candidate { id, partial: true }).collect())
    }

    pub(super) fn agent_hit(&self, candidate: &Candidate, text: &str, words: &[Word], rows: &Rows) -> Result<AgentHit> {
        let expression = if candidate.partial { Some(any_of(words)) } else { match_expression(text) };
        let snippet = match expression {
            Some(expression) => self.page_snippet(&expression, candidate.id)?,
            None => None,
        };
        let fields = rows.get(&candidate.id).map(|row| row.matched_fields(text, words)).unwrap_or_default();
        Ok(AgentHit { node: self.get_node(candidate.id)?, snippet, fields, partial: candidate.partial })
    }
}
