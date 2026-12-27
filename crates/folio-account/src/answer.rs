/// What the browser brought back with this sign-in's state.
#[derive(Debug, PartialEq, Eq)]
pub enum Answer {
    Code(Returned),
    /// The person or the server said no. Holds the server's `error` word.
    Declined(String),
}

/// The code and whatever else came with it.
#[derive(Debug, PartialEq, Eq)]
pub struct Returned {
    pub code: String,
    pub(crate) fields: Vec<(String, String)>,
}

/// A field that came more than once, so nobody can tell which one is meant.
#[derive(Debug, PartialEq, Eq)]
pub struct Repeated;

impl Returned {
    pub fn field(&self, key: &str) -> Result<Option<&str>, Repeated> {
        let mut found = self.fields.iter().filter(|(name, _)| name == key).map(|(_, value)| value.as_str());
        let first = found.next();
        if found.next().is_some() { Err(Repeated) } else { Ok(first) }
    }
}
