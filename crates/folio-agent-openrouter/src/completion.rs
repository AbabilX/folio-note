use crate::provider::TurnError;
use crate::state::Shared;
use crate::stream::{Completion, StreamPiece};
use folio_agent_protocol::AgentEvent;
use serde_json::Value;
use std::io::BufRead;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;

const RETRY_WAITS: [u64; 2] = [1, 4];

pub fn wait_unless_stopped(stop: &AtomicBool, seconds: u64) {
    for _ in 0..seconds * 10 {
        if stop.load(Ordering::SeqCst) {
            return;
        }
        std::thread::sleep(Duration::from_millis(100));
    }
}

pub fn complete(shared: &Shared, stop: &AtomicBool, body: &Value) -> Result<Completion, TurnError> {
    let mut attempt = 0;
    loop {
        match shared.provider.open_stream(body, stop) {
            Ok(reader) => return read_stream(shared, stop, reader),
            Err(error) if error.retryable && attempt < RETRY_WAITS.len() => {
                wait_unless_stopped(stop, RETRY_WAITS[attempt]);
                attempt += 1;
                if stop.load(Ordering::SeqCst) {
                    return Err(error);
                }
            }
            Err(error) => return Err(error),
        }
    }
}

fn read_stream(shared: &Shared, stop: &AtomicBool, reader: Box<dyn BufRead + Send>) -> Result<Completion, TurnError> {
    let (text_id, thought_id) = {
        let mut state = shared.state();
        (state.next_id("or-text"), state.next_id("or-thought"))
    };
    let mut stream = shared.provider.reader();
    for line in reader.lines() {
        if stop.load(Ordering::SeqCst) {
            break;
        }
        let line = line.map_err(|error| shared.provider.lost_connection(&error))?;
        let pieces = stream.feed_line(&line);
        if stream.too_big() {
            let name = shared.provider.name();
            return Err(TurnError::new(format!("{name} sent something Folio Note could not read. The reply was far too long, so Folio Note stopped reading it.")));
        }
        for piece in pieces {
            let event = match piece {
                StreamPiece::Text(text) => AgentEvent::MessageDelta { item_id: text_id.clone(), text },
                StreamPiece::Reasoning(text) => AgentEvent::ThoughtDelta { item_id: thought_id.clone(), text },
                StreamPiece::Tool(tool) => AgentEvent::Tool { tool },
                StreamPiece::Done => continue,
            };
            shared.emit_live(stop, event);
        }
    }
    Ok(stream.finish())
}
