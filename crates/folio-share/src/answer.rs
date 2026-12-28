use crate::meter::Meter;
use crate::problem::Problem;
use folio_account::ServerError;
use serde::Deserialize;
use serde::de::DeserializeOwned;
use std::io::Read;

const MAX_ANSWER: u64 = 1024 * 1024;

/// An outer error is about the token, so the account can swap it and ask again.
pub type Reply<T> = Result<Result<T, Problem>, ServerError>;

#[derive(Deserialize)]
struct Good<T> {
    data: T,
}

#[derive(Default, Deserialize)]
struct Bad {
    #[serde(default)]
    error: String,
}

/// A request that never arrived, or was stopped by the person.
pub fn not_reached(meter: Option<&Meter>) -> Problem {
    if meter.is_some_and(Meter::is_cancelled) { Problem::Cancelled } else { Problem::Offline }
}

fn refusal(status: u16, response: ureq::Response) -> Problem {
    let word = serde_json::from_reader::<_, Bad>(response.into_reader().take(MAX_ANSWER)).unwrap_or_default().error;
    Problem::from_server(status, &word)
}

type Outcome = Result<ureq::Response, ureq::Error>;

/// Only a plain 200 counts: a redirect is never followed and never believed.
pub fn body(outcome: Outcome, meter: Option<&Meter>) -> Result<ureq::Response, Problem> {
    match outcome {
        Ok(response) if response.status() == 200 => Ok(response),
        Ok(_) => Err(Problem::ServerError),
        Err(ureq::Error::Status(status, response)) => Err(refusal(status, response)),
        Err(ureq::Error::Transport(_)) => Err(not_reached(meter)),
    }
}

pub fn data<T: DeserializeOwned>(outcome: Outcome, meter: Option<&Meter>) -> Result<T, Problem> {
    let response = body(outcome, meter)?;
    let mut text = Vec::new();
    response.into_reader().take(MAX_ANSWER).read_to_end(&mut text).map_err(|_| not_reached(meter))?;
    serde_json::from_slice::<Good<T>>(&text).map(|good| good.data).map_err(|_| Problem::ServerError)
}

pub fn signed_data<T: DeserializeOwned>(outcome: Outcome, meter: Option<&Meter>) -> Reply<T> {
    match outcome {
        Err(ureq::Error::Status(401, _)) => Err(ServerError::BadToken),
        outcome => Ok(data(outcome, meter)),
    }
}
