#[derive(Debug, PartialEq)]
pub enum FetchFailure {
    NotPublished,
    Offline,
    Other,
}

const CURL_OFFLINE_CODES: [i32; 4] = [5, 6, 7, 28];

pub fn classify(exit_code: Option<i32>, stderr: &str) -> FetchFailure {
    if stderr.contains("returned error: 404") || stderr.contains("returned error: 403") {
        return FetchFailure::NotPublished;
    }
    match exit_code {
        Some(code) if CURL_OFFLINE_CODES.contains(&code) => FetchFailure::Offline,
        _ => FetchFailure::Other,
    }
}

#[cfg(test)]
mod tests {
    use super::{FetchFailure, classify};

    #[test]
    fn a_missing_manifest_means_nothing_is_published_yet() {
        assert_eq!(classify(Some(22), "curl: (22) The requested URL returned error: 404"), FetchFailure::NotPublished);
        assert_eq!(classify(Some(22), "curl: (22) The requested URL returned error: 403"), FetchFailure::NotPublished);
        assert_eq!(classify(Some(56), "curl: (56) The requested URL returned error: 404"), FetchFailure::NotPublished);
    }

    #[test]
    fn no_network_is_offline() {
        assert_eq!(classify(Some(6), "curl: (6) Could not resolve host"), FetchFailure::Offline);
        assert_eq!(classify(Some(7), "curl: (7) Failed to connect"), FetchFailure::Offline);
        assert_eq!(classify(Some(28), "curl: (28) Operation timed out"), FetchFailure::Offline);
    }

    #[test]
    fn a_server_error_is_something_else() {
        assert_eq!(classify(Some(22), "curl: (22) The requested URL returned error: 500"), FetchFailure::Other);
        assert_eq!(classify(Some(56), "curl: (56) The requested URL returned error: 502"), FetchFailure::Other);
        assert_eq!(classify(None, ""), FetchFailure::Other);
    }
}
