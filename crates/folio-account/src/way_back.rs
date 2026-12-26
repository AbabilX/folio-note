use crate::answer_page::Page;
use crate::status::Problem;
use std::io::{Read, Write};
use std::net::{Ipv4Addr, Shutdown, TcpListener, TcpStream};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc::{Sender, channel};
use std::time::{Duration, Instant};
use url::Url;

const PATH: &str = "/oauth";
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
    Code(String),
    Declined,
    NotThisSignIn,
    SomethingElse,
}

impl WayBack {
    pub fn open() -> std::io::Result<Self> {
        let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0))?;
        listener.set_nonblocking(true)?;
        let port = listener.local_addr()?.port();
        Ok(Self { listener, port })
    }

    pub fn redirect_uri(&self) -> String {
        format!("http://127.0.0.1:{}{PATH}", self.port)
    }

    /// Waits for the answer that carries this sign-in's state. Any other visit
    /// is turned away and changes nothing.
    pub fn wait(&self, state: &str, until: Instant, cancelled: &AtomicBool) -> Result<(String, Browser), Problem> {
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
                let (state, sender) = (state.to_string(), sender.clone());
                std::thread::spawn(move || receive(stream, &state, &sender));
            }
            while let Ok(answer) = visits.try_recv() {
                open -= 1;
                match answer {
                    Some((Visit::Code(code), browser)) => return Ok((code, browser)),
                    Some((Visit::Declined, browser)) => {
                        browser.show(Page::Cancelled);
                        return Err(Problem::Cancelled);
                    }
                    _ => {}
                }
            }
            std::thread::sleep(LOOK_AGAIN);
        }
    }
}

/// Reads one visitor and reports the ones that matter; the others get their
/// page here.
fn receive(mut stream: TcpStream, state: &str, sender: &Sender<Option<(Visit, Browser)>>) {
    let visit = read_request(&mut stream).map(|request| understand(&request, state));
    let report = match visit {
        Some(Visit::NotThisSignIn) => {
            Browser(stream).show(Page::NotThisSignIn);
            None
        }
        Some(Visit::SomethingElse) => {
            Browser(stream).show(Page::NotFound);
            None
        }
        Some(visit) => Some((visit, Browser(stream))),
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

fn understand(request: &str, state: &str) -> Visit {
    let Some(target) = request.lines().next().and_then(|line| line.strip_prefix("GET ")).and_then(|line| line.split(' ').next()) else {
        return Visit::SomethingElse;
    };
    if target.split('?').next() != Some(PATH) {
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
    if only("error").is_some() {
        return Visit::Declined;
    }
    match only("code") {
        Some(code) if !code.is_empty() && code.len() <= MAX_CODE_CHARS => Visit::Code(code),
        _ => Visit::NotThisSignIn,
    }
}

#[cfg(test)]
mod tests {
    use super::WayBack;
    use crate::status::Problem;
    use std::sync::atomic::AtomicBool;
    use std::time::{Duration, Instant};

    #[test]
    fn listens_on_this_computer_only_and_gives_up_in_time() {
        let way_back = WayBack::open().unwrap();
        assert!(way_back.listener.local_addr().unwrap().ip().is_loopback());
        assert!(way_back.port >= 1024);
        let until = Instant::now() + Duration::from_millis(120);
        assert_eq!(way_back.wait("s", until, &AtomicBool::new(false)).err(), Some(Problem::TooLate));
    }
}
