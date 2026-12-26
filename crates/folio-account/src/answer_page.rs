/// The small page the browser shows when it comes back to Folio Note. It holds
/// fixed text only, never anything from the request.
pub enum Page {
    SignedIn,
    Cancelled,
    Failed,
    NotThisSignIn,
    NotFound,
}

const STYLE: &str = "body{margin:0;min-height:100vh;display:grid;place-items:center;background:#fafaff;color:#16161d;font:16px/1.5 system-ui,sans-serif;text-align:center}main{padding:24px;max-width:400px}h1{margin:0 0 8px;font-size:24px}p{margin:0;color:#5b5b66}@media(prefers-color-scheme:dark){body{background:#16171c;color:#f1f1f5}p{color:#a9abb8}}";

impl Page {
    pub fn as_response(&self) -> String {
        let (status, title, text) = match self {
            Page::SignedIn => ("200 OK", "You are signed in", "Go back to Folio Note. You can close this tab."),
            Page::Cancelled => ("200 OK", "Sign-in was cancelled", "Go back to Folio Note. You can close this tab."),
            Page::Failed => ("200 OK", "Could not sign in", "Go back to Folio Note and try again."),
            Page::NotThisSignIn => ("400 Bad Request", "This page is not for this sign-in", "Go back to Folio Note and start again."),
            Page::NotFound => ("404 Not Found", "Nothing here", "This address belongs to Folio Note."),
        };
        let body = format!("<!doctype html><html lang=\"en\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width\"><title>Folio Note</title><style>{STYLE}</style><main><h1>{title}</h1><p>{text}</p></main></html>");
        format!(
            "HTTP/1.1 {status}\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nCache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nX-Content-Type-Options: nosniff\r\nContent-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'\r\nConnection: close\r\n\r\n{body}",
            body.len()
        )
    }
}
