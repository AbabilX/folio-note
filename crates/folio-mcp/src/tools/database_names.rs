use folio_store::{DatabaseField, name_key};

pub const BUILT_INS: [(&str, &str); 5] = [("status", "Status"), ("date", "Date"), ("tags", "Tags"), ("url", "Link"), ("url", "URL")];

pub fn shaped(name: &str) -> String {
    name_key(&name.split_whitespace().collect::<Vec<_>>().join(" "))
}

pub fn custom<'a>(fields: &'a [DatabaseField], name: &str) -> Option<&'a DatabaseField> {
    let wanted = shaped(name);
    fields.iter().find(|field| shaped(&field.name) == wanted)
}

pub fn built_in(name: &str) -> Option<(&'static str, &'static str)> {
    let wanted = shaped(name);
    BUILT_INS.into_iter().find(|(_, label)| shaped(label) == wanted)
}

pub fn unknown_field(fields: &[DatabaseField], name: &str) -> String {
    let own = fields.iter().map(|field| field.name.as_str());
    let all: Vec<&str> = own.chain(["Status", "Date", "Tags", "Link"]).collect();
    format!("there is no field \"{name}\". Fields: {}", all.join(", "))
}

pub fn existing<'a>(fields: &'a [DatabaseField], name: &str) -> Result<&'a DatabaseField, String> {
    custom(fields, name).ok_or_else(|| unknown_field(fields, name))
}

pub fn named_error(name: &str, error: String) -> String {
    format!("field \"{name}\": {error}")
}
