use super::agent_search_words::{Word, has_whole_word, starts_a_word, terms};
use super::{Result, Store, db_err, name_key};
use rusqlite::params;
use std::collections::{BTreeMap, HashMap};

const MAX_SHOWN_FIELDS: usize = 3;
const MAX_SHOWN_CHARS: usize = 200;

const LIVE_ROW: &str = "
SELECT nodes.id, nodes.title FROM nodes
JOIN databases ON databases.page_id = nodes.parent_id
JOIN nodes AS holder ON holder.id = databases.page_id AND holder.trashed_at IS NULL
WHERE nodes.kind = 'page' AND nodes.trashed_at IS NULL AND (?1 IS NULL OR nodes.space_id = ?1)";

const VALUES: &str = "
SELECT live.id, live.title, fields.name, CASE fields.kind
    WHEN 'select' THEN (SELECT json_extract(o.value, '$.name') FROM json_each(fields.options) AS o
        WHERE json_extract(o.value, '$.id') = CAST(v.value AS INTEGER))
    WHEN 'multi_select' THEN (SELECT group_concat(json_extract(o.value, '$.name'), ', ')
        FROM json_each(CASE WHEN json_valid(v.value) THEN v.value ELSE '[]' END) AS chosen
        JOIN json_each(fields.options) AS o ON json_extract(o.value, '$.id') = chosen.value)
    ELSE v.value END
FROM live JOIN database_values AS v ON v.page_id = live.id
JOIN database_fields AS fields ON fields.id = v.field_id
WHERE fields.kind != 'checkbox'";

const PROPERTIES: &str = "
SELECT live.id, live.title, 'Date', p.date FROM live JOIN page_properties AS p ON p.page_id = live.id
UNION ALL SELECT live.id, live.title, 'Link', p.url FROM live JOIN page_properties AS p ON p.page_id = live.id
UNION ALL SELECT live.id, live.title, 'Tags', group_concat(t.tag, ', ') FROM live
    JOIN page_tags AS t ON t.page_id = live.id GROUP BY live.id";

struct Fact {
    label: String,
    shown: String,
    key: String,
}

pub(super) struct RowFacts {
    title_key: String,
    facts: Vec<Fact>,
}

pub(super) type Rows = BTreeMap<i64, RowFacts>;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct RowValue {
    pub field: String,
    pub value: String,
}

impl RowFacts {
    fn has_word_start(&self, term: &str) -> bool {
        starts_a_word(&self.title_key, term) || self.facts.iter().any(|fact| starts_a_word(&fact.key, term))
    }

    pub fn has_every_term(&self, text: &str) -> bool {
        let keys: Vec<String> = terms(text).into_iter().map(name_key).collect();
        let in_a_value = |term: &String| self.facts.iter().any(|fact| starts_a_word(&fact.key, term));
        keys.iter().any(in_a_value) && keys.iter().all(|term| self.has_word_start(term))
    }

    pub fn holds_phrase(&self, text: &str) -> bool {
        let phrase = name_key(text);
        !phrase.is_empty() && self.facts.iter().any(|fact| fact.key.contains(&phrase))
    }

    pub fn has_word(&self, word: &Word) -> bool {
        word.forms.iter().any(|form| self.has_word_start(&name_key(form)))
    }

    pub fn has_whole_value_word(&self, key: &str) -> bool {
        self.facts.iter().any(|fact| has_whole_word(&fact.key, key))
    }

    pub fn matched_fields(&self, text: &str, words: &[Word]) -> Vec<String> {
        let phrase = name_key(text);
        let forms: Vec<String> = words.iter().flat_map(|word| &word.forms).map(|form| name_key(form)).collect();
        let matches = |fact: &&Fact| {
            (!phrase.is_empty() && fact.key.contains(&phrase)) || forms.iter().any(|form| starts_a_word(&fact.key, form))
        };
        let shown = self.facts.iter().filter(matches).take(MAX_SHOWN_FIELDS);
        shown.map(|fact| format!("{}: {}", fact.label, cut(&fact.shown))).collect()
    }
}

fn one_line(text: &str) -> String {
    text.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn cut(text: &str) -> String {
    let mut kept: String = text.chars().take(MAX_SHOWN_CHARS).collect();
    if kept.len() < text.len() {
        kept.push('…');
    }
    kept
}

impl Store {
    fn add_facts(&self, rows: &mut Rows, select: &str, space_id: Option<i64>) -> Result<()> {
        let sql = format!("WITH live AS ({LIVE_ROW}) {select}");
        let mut statement = self.conn.prepare_cached(&sql).map_err(db_err)?;
        let mut found = statement.query(params![space_id]).map_err(db_err)?;
        while let Some(row) = found.next().map_err(db_err)? {
            let title: String = row.get(1).map_err(db_err)?;
            let Ok(value) = row.get_ref(3).map_err(db_err)?.as_str() else {
                continue;
            };
            let entry = rows.entry(row.get(0).map_err(db_err)?);
            let entry = entry.or_insert_with(|| RowFacts { title_key: name_key(&title), facts: Vec::new() });
            let shown = one_line(value);
            entry.facts.push(Fact { label: row.get(2).map_err(db_err)?, key: name_key(&shown), shown });
        }
        Ok(())
    }

    pub fn row_values(&self, space_id: Option<i64>) -> Result<HashMap<i64, Vec<RowValue>>> {
        let value_of = |fact: Fact| RowValue { field: fact.label, value: fact.shown };
        let rows = self.row_facts(space_id)?.into_iter();
        Ok(rows.map(|(id, row)| (id, row.facts.into_iter().map(value_of).collect())).collect())
    }

    pub(super) fn row_facts(&self, space_id: Option<i64>) -> Result<Rows> {
        let mut rows = Rows::new();
        self.add_facts(&mut rows, VALUES, space_id)?;
        self.add_facts(&mut rows, PROPERTIES, space_id)?;
        Ok(rows)
    }
}
