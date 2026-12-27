use crate::answer::{Answer, Returned};
use crate::answer_page::Page;
use crate::status::Problem;
use std::io::{Read, Write};
use std::net::{Ipv4Addr, Shutdown, TcpListener, TcpStream};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc::{Sender, channel};
use std::time::{Duration, Instant};
use url::Url;

const LOOK_AGAIN: Duration = Duration::from_millis(50);
const REQUEST_WAIT: Duration = Duration::from_secs(5);
const MAX_REQUEST_BYTES: usize = 16 * 1024;
const MAX_CODE_CHARS: usize = 512;
const MAX_OPEN: usize = 32;

/// The door the browser comes back through: this computer's own address, a port
/// the system picks, open for one sign-in only.
pub struct WayBack {
    listener: TcpListener,
    port: u16,
    path: &'static str,
}

/// The browser that brought the answer. It waits for its page.
pub struct Browser(TcpStream);

impl Browser {
    pub fn show(mut self, page: Page) {
        let _ = self.0.write_all(page.as_response().as_bytes());
        let _ = self.0.shutdown(Shutdown::Write);
    }
}

#[derive(Debug, PartialEq, Eq)]
enum Visit {
    Answer(Answer),
    NotThisSignIn,
    SomethingElse,
}

impl WayBack {
    pub fn open(path: &'static str) -> std::io::Result<Self> {
        let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0))?;
        listener.set_nonblocking(true)?;
        let port = listener.local_addr()?.port();
        Ok(Self { listener, port, path })
    }

    pub fn redirect_uri(&self) -> String {
        format!("http://127.0.0.1:{}{}", self.port, self.path)
    }

    /// Waits for the answer that carries this sign-in's state. Any other visit
    /// is turned away and changes nothing.
    pub fn wait(&self, state: &str, until: Instant, cancelled: &AtomicBool) -> Result<(Answer, Browser), Problem> {
        let (sender, visits) = channel();
        let mut open = 0;
        loop {
            if cancelled.load(Ordering::SeqCst) {
                return Err(Problem::Cancelled);
            }
            if Instant::now() >= until {
                return Err(Problem::TooLate);
            }
            // Each visitor is read on its own: browsers open spare connections
            // that never say anything.
            if open < MAX_OPEN && let Ok((stream, _)) = self.listener.accept() {
                open += 1;
                let (path, state, sender) = (self.path, state.to_string(), sender.clone());
                std::thread::spawn(move || receive(stream, path, &state, &sender));
            }
            while let Ok(answer) = visits.try_recv() {
                open -= 1;
                if let Some(answer) = answer {
                    return Ok(answer);
                }
            }
            std::thread::sleep(LOOK_AGAIN);
        }
    }
}

/// Reads one visitor and reports the ones that matter; the others get their
/// page here.
fn receive(mut stream: TcpStream, path: &str, state: &str, sender: &Sender<Option<(Answer, Browser)>>) {
    let visit = read_request(&mut stream).map(|request| understand(&request, path, state));
    let report = match visit {
        Some(Visit::NotThisSignIn) => {
            Browser(stream).show(Page::NotThisSignIn);
            None
        }
        Some(Visit::SomethingElse) => {
            Browser(stream).show(Page::NotFound);
            None
        }
        Some(Visit::Answer(answer)) => Some((answer, Browser(stream))),
        None => None,
    };
    let _ = sender.send(report);
}

fn read_request(stream: &mut TcpStream) -> Option<String> {
    let until = Instant::now() + REQUEST_WAIT;
    stream.set_nonblocking(false).ok()?;
    stream.set_write_timeout(Some(REQUEST_WAIT)).ok()?;
    let (mut request, mut part) = (Vec::new(), [0u8; 2048]);
    while !request.windows(4).any(|end| end == b"\r\n\r\n") {
        let left = until.checked_duration_since(Instant::now()).filter(|left| !left.is_zero())?;
        stream.set_read_timeout(Some(left)).ok()?;
        let count = stream.read(&mut part).ok()?;
        request.extend_from_slice(&part[..count]);
        if count == 0 || request.len() > MAX_REQUEST_BYTES {
            return None;
        }
    }
    String::from_utf8(request).ok()
}

fn understand(request: &str, path: &str, state: &str) -> Visit {
    let Some(target) = request.lines().next().and_then(|line| line.strip_prefix("GET ")).and_then(|line| line.split(' ').next()) else {
        return Visit::SomethingElse;
    };
    if target.split('?').next() != Some(path) {
        return Visit::SomethingElse;
    }
    let Ok(url) = Url::parse(&format!("http://127.0.0.1{target}")) else {
        return Visit::NotThisSignIn;
    };
    // A value that is given twice counts as missing.
    let only = |key: &str| {
        let mut found = url.query_pairs().filter(|(name, _)| name == key).map(|(_, value)| value.into_owned());
        let first = found.next();
        if found.next().is_some() { None } else { first }
    };
    if only("state").as_deref() != Some(state) {
        return Visit::NotThisSignIn;
    }
    if let Some(error) = only("error") {
        return Visit::Answer(Answer::Declined(error));
    }
    match only("code") {
        Some(code) if !code.is_empty() && code.len() <= MAX_CODE_CHARS => {
            let fields = url.query_pairs().map(|(name, value)| (name.into_owned(), value.into_owned())).collect();
            Visit::Answer(Answer::Code(Returned { code, fields }))
        }
        _ => Visit::NotThisSignIn,
    }
}

#[cfg(test)]
mod tests {
    use super::{Visit, WayBack, understand};
    use crate::answer::{Answer, Repeated};
    use crate::status::Problem;
    use std::sync::atomic::AtomicBool;
    use std::time::{Duration, Instant};

    #[test]
    fn listens_on_this_computer_only_and_gives_up_in_time() {
        let way_back = WayBack::open("/oauth").unwrap();
        assert!(way_back.listener.local_addr().unwrap().ip().is_loopback());
        assert!(way_back.port >= 1024);
        let until = Instant::now() + Duration::from_millis(120);
        assert_eq!(way_back.wait("s", until, &AtomicBool::new(false)).err(), Some(Problem::TooLate));
    }

    #[test]
    fn hands_over_the_other_fields_and_notices_repeated_ones() {
        let visit = understand("GET /back?code=c&state=s&client_id=a&iss=x&iss=y HTTP/1.1\r\n\r\n", "/back", "s");
        let Visit::Answer(Answer::Code(returned)) = visit else { panic!("{visit:?}") };
        assert_eq!(returned.code, "c");
        assert_eq!(returned.field("client_id"), Ok(Some("a")));
        assert_eq!(returned.field("scope"), Ok(None));
        assert_eq!(returned.field("iss"), Err(Repeated));
        assert_eq!(understand("GET /oauth?code=c&state=s HTTP/1.1\r\n\r\n", "/back", "s"), Visit::SomethingElse);
        let refused = understand("GET /back?error=access_denied&state=s HTTP/1.1\r\n\r\n", "/back", "s");
        assert_eq!(refused, Visit::Answer(Answer::Declined("access_denied".into())));
    }
}
