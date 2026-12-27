use crate::openai::FakeOpenAi;
use folio_agent_chatgpt::{ChatGpt, Problem, Status};
use std::io::{Read, Write};
use std::net::TcpStream;
use std::time::Duration;

/// What the person does on OpenAI's page.
#[derive(Clone, Copy, PartialEq, Eq)]
pub enum Choice {
    Allow,
    Decline,
    /// Closes the page and presses Cancel in Folio Note.
    Cancel,
}

pub fn sign_in(openai: &FakeOpenAi, chatgpt: &ChatGpt, user: usize, choice: Choice) -> Result<Status, Problem> {
    std::thread::scope(|scope| {
        chatgpt.sign_in(false, |url| {
            let url = url.to_string();
            scope.spawn(move || match choice {
                Choice::Cancel => {
                    std::thread::sleep(Duration::from_millis(30));
                    chatgpt.cancel();
                }
                _ => {
                    let (redirect_uri, fields) = openai.authorize(user, &url, choice == Choice::Allow);
                    go_back(&redirect_uri, &fields);
                }
            });
            Ok(())
        })
    })
}

fn go_back(redirect_uri: &str, fields: &str) {
    let url = url::Url::parse(redirect_uri).expect("a way back");
    let Ok(mut stream) = TcpStream::connect(("127.0.0.1", url.port().unwrap_or(0))) else { return };
    let _ = write!(stream, "GET {}?{fields} HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n", url.path());
    let _ = stream.read_to_string(&mut String::new());
}
