use super::{Result, Store, db_err, rules};
use rusqlite::params;

impl Store {
    fn depth_of(&self, id: i64) -> Result<i64> {
        self.conn
            .query_row(
                "WITH RECURSIVE ancestors(id) AS (
                    SELECT ?1
                    UNION ALL
                    SELECT nodes.parent_id FROM nodes JOIN ancestors ON nodes.id = ancestors.id
                    WHERE nodes.parent_id IS NOT NULL
                 )
                 SELECT COUNT(*) FROM ancestors",
                [id],
                |row| row.get(0),
            )
            .map_err(db_err)
    }

    fn subtree_height(&self, id: i64, trashed_at: Option<i64>) -> Result<i64> {
        self.conn
            .query_row(
                "WITH RECURSIVE subtree(id, level) AS (
                    SELECT ?1, 1
                    UNION ALL
                    SELECT nodes.id, subtree.level + 1 FROM nodes JOIN subtree ON nodes.parent_id = subtree.id
                    WHERE nodes.trashed_at IS ?2
                 )
                 SELECT MAX(level) FROM subtree",
                params![id, trashed_at],
                |row| row.get(0),
            )
            .map_err(db_err)
    }

    pub(super) fn fits_under(&self, parent_id: Option<i64>, height: i64) -> Result<bool> {
        let parent_depth = match parent_id {
            Some(parent_id) => self.depth_of(parent_id)?,
            None => 0,
        };
        Ok(parent_depth + height <= rules::MAX_DEPTH)
    }

    pub(super) fn check_room(&self, parent_id: Option<i64>, moving_id: Option<i64>) -> Result<()> {
        let height = match moving_id {
            Some(id) => self.subtree_height(id, None)?,
            None => 1,
        };
        if self.fits_under(parent_id, height)? {
            Ok(())
        } else {
            Err(rules::too_deep_message())
        }
    }

    pub(super) fn trashed_subtree_fits_under(&self, parent_id: Option<i64>, id: i64, trashed_at: i64) -> Result<bool> {
        self.fits_under(parent_id, self.subtree_height(id, Some(trashed_at))?)
    }
}
