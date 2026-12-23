use super::args;
use chrono::{Days, NaiveDate};
use folio_store::block_date;
use serde_json::Value;

const WEEK_DAYS: u64 = 7;

pub enum Due {
    Any,
    Overdue(NaiveDate),
    Today(NaiveDate),
    Week(NaiveDate),
    Undated,
}

fn parsed(text: &str) -> Option<NaiveDate> {
    let date = NaiveDate::parse_from_str(text, "%Y-%m-%d").ok()?;
    (date.to_string() == text).then_some(date)
}

fn today_of(arguments: &Value) -> Result<NaiveDate, String> {
    match args::optional_text(arguments, "today")? {
        Some(text) => parsed(text).ok_or_else(|| "today must be a real day like 2026-12-20".to_string()),
        None => Ok(chrono::Utc::now().date_naive()),
    }
}

impl Due {
    pub fn read(arguments: &Value) -> Result<Due, String> {
        let today = today_of(arguments)?;
        match args::optional_text(arguments, "due")? {
            None => Ok(Due::Any),
            Some("overdue") => Ok(Due::Overdue(today)),
            Some("today") => Ok(Due::Today(today)),
            Some("week") => Ok(Due::Week(today)),
            Some("none") => Ok(Due::Undated),
            Some(other) => Err(format!("due \"{other}\" is not understood; use overdue, today, week or none")),
        }
    }

    pub fn wants(&self, date: Option<&str>) -> bool {
        let date = date.and_then(parsed);
        match *self {
            Due::Any => true,
            Due::Overdue(today) => date.is_some_and(|date| date < today),
            Due::Today(today) => date == Some(today),
            Due::Week(today) => date.is_some_and(|date| date >= today && Some(date) <= today.checked_add_days(Days::new(WEEK_DAYS))),
            Due::Undated => date.is_none(),
        }
    }
}

pub fn date_in(task_text: &str) -> Option<String> {
    let doc = folio_markdown::markdown_to_doc(&format!("x {task_text}"), &|_| None);
    block_date(&doc["content"][0])
}
