use crate::answer::not_reached;
use crate::api::{Api, UploadPlace};
use crate::clean::PieceReader;
use crate::document::{Place, Places};
use crate::limits::{BYTES_A_CALL, FILES_A_CALL};
use crate::meter::Meter;
use crate::problem::Problem;
use crate::shared_file::SharedFile;
use folio_account::Account;
use serde_json::json;

const TRIES: usize = 2;

/// How many files the next question takes: few enough to be sent while their
/// addresses still work.
fn next_call(files: &[&SharedFile]) -> usize {
    let mut bytes = 0;
    let fits = files.iter().take(FILES_A_CALL).take_while(|file| {
        bytes += file.size;
        bytes <= BYTES_A_CALL
    });
    fits.count().max(1)
}

/// Sends every file the server does not have yet.
pub fn upload_all(api: &Api, account: &Account, code: Option<&str>, files: &[&SharedFile], meter: &Meter) -> Result<Places, Problem> {
    let mut places = Places::new();
    let mut left = files;
    while !left.is_empty() {
        if meter.is_cancelled() {
            return Err(Problem::Cancelled);
        }
        let (now, later) = left.split_at(next_call(left));
        let question = now.iter().map(|file| json!({"sha256": file.sha256, "size": file.size, "type": file.mime, "name": file.name})).collect();
        let answers = api.ask_places(account, code, &serde_json::Value::Array(question))?;
        if answers.len() != now.len() || !answers.iter().all(|answer| api.is_file_address(&answer.url)) {
            return Err(Problem::ServerError);
        }
        for (file, answer) in now.iter().zip(answers) {
            upload_one(api, file, &answer, meter)?;
            places.insert(file.sha256.clone(), Place { id: answer.id, url: answer.url });
        }
        left = later;
    }
    Ok(places)
}

fn upload_one(api: &Api, file: &SharedFile, place: &UploadPlace, meter: &Meter) -> Result<(), Problem> {
    let before = meter.done();
    let Some(address) = &place.upload_url else {
        meter.set_done(before + file.size);
        return Ok(());
    };
    if !api.is_upload_address(address) {
        return Err(Problem::ServerError);
    }
    let mut outcome = Err(Problem::Offline);
    for _ in 0..TRIES {
        meter.set_done(before);
        outcome = send_once(api, file, address, place, meter);
        if outcome != Err(Problem::Offline) {
            break;
        }
    }
    outcome
}

fn send_once(api: &Api, file: &SharedFile, address: &str, place: &UploadPlace, meter: &Meter) -> Result<(), Problem> {
    let bytes = PieceReader::open(&file.path, &file.pieces).map_err(|_| Problem::FileUnreadable)?;
    let request = place.headers.iter().fold(api.plain("PUT", address), |request, (name, value)| request.set(name, value));
    match request.set("Content-Length", &file.size.to_string()).send(meter.count(bytes)) {
        Ok(response) if (200..300).contains(&response.status()) => Ok(()),
        Err(ureq::Error::Transport(_)) => Err(not_reached(Some(meter))),
        _ => Err(Problem::ServerError),
    }
}
