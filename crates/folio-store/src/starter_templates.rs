use super::{Node, Result, Store, db_err};
use folio_markdown::markdown_to_doc;

pub const TEMPLATES_FOLDER: &str = "Templates";

const MEETING_NOTES: &str = "# {{title}}

**Date:** {{date}} {{time}}

**People:**

## Agenda

- 

## Notes

## Decisions

## Action items

- [ ] ";

const PROJECT_BRIEF: &str = "# {{title}}

**Started:** {{date}}

## Goal

What are we trying to do, and why now?

## Scope

- In:
- Out:

## Milestones

- [ ] First milestone

## Risks

## Links";

const WEEKLY_REVIEW: &str = "# {{title}}

**Week of:** {{date}}

## What went well

## What did not

## Done this week

- [ ] 

## Next week

- [ ] ";

const STARTERS: [(&str, &str); 3] = [
    ("Meeting notes", MEETING_NOTES),
    ("Project brief", PROJECT_BRIEF),
    ("Weekly review", WEEKLY_REVIEW),
];

impl Store {
    pub fn add_starter_templates(&self, space_id: i64) -> Result<Vec<Node>> {
        let transaction = self.write_transaction()?;
        self.get_space(space_id)?;
        let folder = self.find_or_create_folder(space_id, None, TEMPLATES_FOLDER)?;
        let mut made = Vec::new();
        for (title, markdown) in STARTERS {
            if self.find_child(space_id, Some(folder.id), "page", title)?.is_some() {
                continue;
            }
            let page = self.create_node(space_id, Some(folder.id), "page", title, None)?;
            let doc = markdown_to_doc(markdown, &|_| None);
            self.write_page_body(page.id, &doc.to_string())?;
            self.set_template(page.id, true)?;
            made.push(self.get_node(page.id)?);
        }
        transaction.commit().map_err(db_err)?;
        Ok(made)
    }
}
