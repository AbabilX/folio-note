use crate::errors::ApiError;
use crate::models::{ModelInfo, parse_models};
use serde::Serialize;
use serde_json::Value;
use std::io::{BufRead, BufReader};
use std::time::Duration;

pub const OPENROUTER_API: &str = "https://openrouter.ai/api/v1";

#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct KeyCheck {
    pub limit_remaining: Option<f64>,
    pub usage: Option<f64>,
    pub free_tier: bool,
}

pub struct Api {
    base_url: String,
    key: String,
    agent: ureq::Agent,
}

fn transport_error(error: &ureq::Transport) -> ApiError {
    let text = error.to_string().to_ascii_lowercase();
    if text.contains("timed out") || text.contains("timeout") { ApiError::Timeout } else { ApiError::Offline }
}

fn api_error(error: ureq::Error) -> ApiError {
    match error {
        ureq::Error::Status(code, response) => {
            let body = response.into_string().unwrap_or_default();
            ApiError::from_status(code, &body)
        }
        ureq::Error::Transport(transport) => transport_error(&transport),
    }
}

pub fn read_error(error: &std::io::Error) -> ApiError {
    match error.kind() {
        std::io::ErrorKind::TimedOut | std::io::ErrorKind::WouldBlock => ApiError::Timeout,
        _ => ApiError::Offline,
    }
}

impl Api {
    pub fn new(base_url: &str, key: &str, read_timeout: Duration) -> Self {
        let agent = ureq::AgentBuilder::new()
            .timeout_connect(Duration::from_secs(15))
            .timeout_read(read_timeout)
            .timeout_write(Duration::from_secs(60))
            .redirects(0)
            .build();
        Self { base_url: base_url.trim_end_matches('/').to_string(), key: key.to_string(), agent }
    }

    fn request(&self, method: &str, path: &str) -> ureq::Request {
        self.agent
            .request(method, &format!("{}{path}", self.base_url))
            .set("Authorization", &format!("Bearer {}", self.key))
            .set("X-Title", "Folio Note")
    }

    pub fn get(&self, path: &str) -> Result<String, ApiError> {
        let response = self.request("GET", path).call().map_err(api_error)?;
        response.into_string().map_err(|error| read_error(&error))
    }

    pub fn post_stream(&self, path: &str, body: &Value) -> Result<Box<dyn BufRead + Send>, ApiError> {
        let response = self
            .request("POST", path)
            .set("Content-Type", "application/json")
            .set("Accept", "text/event-stream")
            .send_string(&body.to_string())
            .map_err(api_error)?;
        Ok(Box::new(BufReader::new(response.into_reader())))
    }

    pub fn check_key(&self) -> Result<KeyCheck, ApiError> {
        let body: Value = serde_json::from_str(&self.get("/key")?).map_err(|_| ApiError::Broken(String::new()))?;
        let data = &body["data"];
        Ok(KeyCheck { limit_remaining: data["limit_remaining"].as_f64(), usage: data["usage"].as_f64(), free_tier: data["is_free_tier"].as_bool().unwrap_or(false) })
    }

    pub fn models(&self) -> Result<Vec<ModelInfo>, ApiError> {
        parse_models(&self.get("/models")?).map_err(ApiError::Broken)
    }
}
