use crate::trouble::Trouble;
use std::io::Read;
use std::time::Duration;

const CONNECT_WAIT: Duration = Duration::from_secs(15);
const MAX_ERROR_BYTES: u64 = 64 * 1024;

/// No redirects: a token must never follow one to another address.
fn builder() -> ureq::AgentBuilder {
    ureq::AgentBuilder::new().timeout_connect(CONNECT_WAIT).redirects(0).user_agent("FolioNote")
}

/// For short questions: the whole answer has to be there in time.
pub fn quick_agent() -> ureq::Agent {
    builder().timeout(Duration::from_secs(20)).build()
}

/// For replies that take as long as they take, but never fall silent.
pub fn stream_agent() -> ureq::Agent {
    builder().timeout_read(Duration::from_secs(300)).timeout_write(Duration::from_secs(60)).build()
}

pub fn trouble_of(error: ureq::Error) -> Trouble {
    match error {
        ureq::Error::Status(code, response) => {
            let request_id = response.header("x-request-id").unwrap_or_default().to_string();
            let body = read_text(response, MAX_ERROR_BYTES).unwrap_or_default();
            Trouble::from_answer(code, &body, &request_id)
        }
        ureq::Error::Transport(transport) => {
            let text = transport.to_string().to_ascii_lowercase();
            if text.contains("timed out") || text.contains("timeout") { Trouble::Timeout } else { Trouble::Offline }
        }
    }
}

/// The whole body, or `Broken` when it is too long or not text. A redirect or
/// another odd status is not an answer either.
pub fn read_ok(response: ureq::Response, limit: u64) -> Result<String, Trouble> {
    if response.status() != 200 {
        return Err(Trouble::Broken);
    }
    read_text(response, limit)
}

fn read_text(response: ureq::Response, limit: u64) -> Result<String, Trouble> {
    let mut bytes = Vec::new();
    response.into_reader().take(limit + 1).read_to_end(&mut bytes).map_err(|error| Trouble::from_reading(&error))?;
    if bytes.len() as u64 > limit {
        return Err(Trouble::Broken);
    }
    String::from_utf8(bytes).map_err(|_| Trouble::Broken)
}
