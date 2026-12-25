use super::super::database_names::{built_in, custom, shaped, unknown_field};
use folio_store::{DatabaseField, DatabaseRow};

pub enum Column<'a> {
    Title,
    Custom(&'a DatabaseField),
    BuiltIn(&'static str, &'static str),
}

pub enum Kind {
    Text,
    Number,
    Date,
    Checkbox,
    Choice(Vec<String>),
    List(Option<Vec<String>>),
}

pub fn column<'a>(fields: &'a [DatabaseField], name: &str) -> Result<Column<'a>, String> {
    if let Some(field) = custom(fields, name) {
        return Ok(Column::Custom(field));
    }
    if ["title", "page"].contains(&shaped(name).as_str()) {
        return Ok(Column::Title);
    }
    let found = built_in(name).map(|(key, label)| Column::BuiltIn(key, label));
    found.ok_or_else(|| unknown_field(fields, name))
}

fn option_names(field: &DatabaseField) -> Vec<String> {
    field.options.iter().map(|option| option.name.clone()).collect()
}

impl Column<'_> {
    pub fn kind(&self) -> Kind {
        match self {
            Column::Title => Kind::Text,
            Column::Custom(field) => match field.kind.as_str() {
                "number" => Kind::Number,
                "date" => Kind::Date,
                "checkbox" => Kind::Checkbox,
                "select" => Kind::Choice(option_names(field)),
                "multi_select" => Kind::List(Some(option_names(field))),
                _ => Kind::Text,
            },
            Column::BuiltIn("status", _) => Kind::Choice(["todo", "doing", "done"].map(String::from).to_vec()),
            Column::BuiltIn("date", _) => Kind::Date,
            Column::BuiltIn("tags", _) => Kind::List(None),
            Column::BuiltIn(..) => Kind::Text,
        }
    }

    fn option_name(field: &DatabaseField, id: &str) -> Option<String> {
        let option = field.options.iter().find(|option| option.id.to_string() == id)?;
        Some(option.name.clone())
    }

    pub fn values(&self, row: &DatabaseRow) -> Vec<String> {
        let properties = &row.properties;
        let found: Vec<String> = match self {
            Column::Title => vec![row.node.title.clone()],
            Column::Custom(field) => {
                let stored = row.values.get(&field.id).map(String::as_str);
                match (field.kind.as_str(), stored) {
                    (_, None) => Vec::new(),
                    ("select", Some(id)) => Self::option_name(field, id).into_iter().collect(),
                    ("multi_select", Some(list)) => {
                        let ids: Vec<i64> = serde_json::from_str(list).unwrap_or_default();
                        ids.iter().filter_map(|id| Self::option_name(field, &id.to_string())).collect()
                    }
                    (_, Some(text)) => vec![text.to_string()],
                }
            }
            Column::BuiltIn("status", _) => vec![properties.status.clone()],
            Column::BuiltIn("date", _) => properties.date.clone().into_iter().collect(),
            Column::BuiltIn("tags", _) => properties.tags.clone(),
            Column::BuiltIn(..) => properties.url.clone().into_iter().collect(),
        };
        found.into_iter().filter(|value| !value.is_empty()).collect()
    }
}
