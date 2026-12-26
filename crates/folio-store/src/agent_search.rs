use super::agent_search_exact::exact_first;
use super::agent_search_words::{clean_query, query_words};
use super::{Node, Result, Store, db_err};
use std::collections::{HashMap, HashSet};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AgentKind {
    Page,
    Folder,
    File,
    Row,
}

#[derive(Debug, Clone, Copy)]
pub struct AgentQuery<'a> {
    pub text: &'a str,
    pub space_id: Option<i64>,
    pub kind: Option<AgentKind>,
    pub limit: i64,
    pub offset: i64,
}

#[derive(Debug, Clone)]
pub struct AgentHit {
    pub node: Node,
    pub snippet: Option<String>,
    pub fields: Vec<String>,
    pub partial: bool,
}

#[derive(Debug, Clone)]
pub struct AgentResults {
    pub hits: Vec<AgentHit>,
    pub next_offset: Option<usize>,
}

pub(super) struct Candidate {
    pub id: i64,
    pub partial: bool,
}

pub(super) struct Scope {
    kinds: HashMap<i64, String>,
    rows: HashSet<i64>,
    wanted: Option<AgentKind>,
}

impl Scope {
    pub fn allows(&self, id: i64) -> bool {
        let Some(kind) = self.kinds.get(&id) else {
            return false;
        };
        match self.wanted {
            None => true,
            Some(AgentKind::Page) => kind == "page",
            Some(AgentKind::Folder) => kind == "folder",
            Some(AgentKind::File) => kind == "file",
            Some(AgentKind::Row) => self.rows.contains(&id),
        }
    }
}

const MAX_RESULTS: i64 = 200;

impl Store {
    fn id_set(&self, sql: &str) -> Result<HashSet<i64>> {
        let mut statement = self.conn.prepare_cached(sql).map_err(db_err)?;
        let rows = statement.query_map([], |row| row.get(0)).map_err(db_err)?;
        rows.collect::<rusqlite::Result<HashSet<_>>>().map_err(db_err)
    }

    fn search_scope(&self, query: &AgentQuery) -> Result<Scope> {
        let sql = "SELECT id, kind FROM nodes WHERE trashed_at IS NULL AND (?1 IS NULL OR space_id = ?1)";
        let mut statement = self.conn.prepare_cached(sql).map_err(db_err)?;
        let rows = statement.query_map([query.space_id], |row| Ok((row.get(0)?, row.get(1)?))).map_err(db_err)?;
        let kinds = rows.collect::<rusqlite::Result<HashMap<_, _>>>().map_err(db_err)?;
        let rows = self.id_set(
            "SELECT nodes.id FROM nodes JOIN databases ON databases.page_id = nodes.parent_id
             WHERE nodes.kind = 'page' AND nodes.trashed_at IS NULL",
        )?;
        Ok(Scope { kinds, rows, wanted: query.kind })
    }

    pub fn search_for_agent(&self, query: &AgentQuery) -> Result<AgentResults> {
        let text = clean_query(query.text);
        let limit = query.limit.clamp(1, MAX_RESULTS) as usize;
        let offset = usize::try_from(query.offset).unwrap_or(0);
        self.catch_up_search_index()?;
        let scope = self.search_scope(query)?;
        let words = query_words(&text);
        let rows = self.row_facts(query.space_id)?;
        let mut found = self.strict_candidates(&text, query.space_id, &rows)?;
        found.retain(|candidate| scope.allows(candidate.id));
        let exactness = self.exactness(&words, query.space_id, &rows)?;
        exact_first(&mut found, &exactness);
        if found.len() < limit {
            let strict: HashSet<i64> = found.iter().map(|candidate| candidate.id).collect();
            let looser = self.any_word_candidates(&words, query.space_id, &rows, &exactness)?;
            found.extend(looser.into_iter().filter(|next| !strict.contains(&next.id) && scope.allows(next.id)));
        }
        let shown = found.iter().skip(offset).take(limit);
        let hits = shown.map(|candidate| self.agent_hit(candidate, &text, &words, &rows)).collect::<Result<Vec<_>>>()?;
        let end = offset.saturating_add(limit);
        Ok(AgentResults { hits, next_offset: (found.len() > end).then_some(end) })
    }
}
