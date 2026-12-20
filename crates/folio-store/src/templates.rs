use super::calendar::Moment;
use super::nodes::{NODE_COLUMNS, node_from_row};
use super::template_text::{fill, fill_json};
use super::{Node, Result, Store, db_err, rules};
use rusqlite::params;

const SUBTREE_PAGES: &str = "WITH RECURSIVE subtree(id) AS (
    SELECT ?1
    UNION ALL
    SELECT nodes.id FROM nodes JOIN subtree ON nodes.parent_id = subtree.id
)
SELECT id, title, content FROM nodes WHERE id IN (SELECT id FROM subtree) AND kind = 'page'";

impl Store {
    pub fn set_template(&self, id: i64, on: bool) -> Result<()> {
        if self.get_node(id)?.kind != "page" {
            return Err("Only a page can be a template".to_string());
        }
        let sql = if on {
            "INSERT OR IGNORE INTO templates (node_id) VALUES (?1)"
        } else {
            "DELETE FROM templates WHERE node_id = ?1"
        };
        self.conn.execute(sql, [id]).map_err(db_err)?;
        Ok(())
    }

    pub fn is_template(&self, id: i64) -> Result<bool> {
        self.conn
            .query_row("SELECT EXISTS (SELECT 1 FROM templates WHERE node_id = ?1)", [id], |row| row.get(0))
            .map_err(db_err)
    }

    pub fn list_templates(&self) -> Result<Vec<Node>> {
        let sql = format!(
            "SELECT {NODE_COLUMNS} FROM nodes WHERE trashed_at IS NULL AND id IN (SELECT node_id FROM templates)
             ORDER BY space_id, position, id"
        );
        let mut statement = self.conn.prepare(&sql).map_err(db_err)?;
        let rows = statement.query_map([], node_from_row).map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)
    }

    pub fn create_from_template(
        &self,
        template_id: i64,
        space_id: i64,
        parent_id: Option<i64>,
        title: Option<&str>,
        moment: &Moment,
    ) -> Result<Node> {
        let transaction = self.write_transaction()?;
        let copy = self.build_from_template(template_id, space_id, parent_id, title, moment)?;
        transaction.commit().map_err(db_err)?;
        self.get_node(copy)
    }

    pub(super) fn build_from_template(
        &self,
        template_id: i64,
        space_id: i64,
        parent_id: Option<i64>,
        title: Option<&str>,
        moment: &Moment,
    ) -> Result<i64> {
        let template = self.get_node(template_id)?;
        if !self.is_template(template_id)? {
            return Err("This page is not a template".to_string());
        }
        self.get_space(space_id)?;
        self.check_parent(space_id, parent_id)?;
        self.check_room(parent_id, Some(template_id))?;
        let given = title.map(str::trim).filter(|text| !text.is_empty()).unwrap_or(&template.title);
        let position = self.next_position(space_id, parent_id)?;
        let copy_id = self.copy_row(template_id, space_id, parent_id, &rules::title(given), position)?;
        self.copy_children(template_id, copy_id, space_id)?;
        self.fill_placeholders(copy_id, moment)?;
        Ok(copy_id)
    }

    fn fill_placeholders(&self, root_id: i64, moment: &Moment) -> Result<()> {
        let mut statement = self.conn.prepare(SUBTREE_PAGES).map_err(db_err)?;
        let rows = statement
            .query_map([root_id], |row| Ok((row.get::<_, i64>(0)?, row.get::<_, String>(1)?, row.get::<_, String>(2)?)))
            .map_err(db_err)?;
        let pages = rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)?;
        for (id, title, content) in pages {
            let new_title = rules::title(&fill(&title, moment, &title));
            let new_content = fill_json(&content, moment, &new_title);
            self.conn
                .execute("UPDATE nodes SET title = ?1, content = ?2 WHERE id = ?3", params![new_title, new_content, id])
                .map_err(db_err)?;
        }
        Ok(())
    }
}
