use crate::http::Api;
use crate::models::ModelInfo;
use std::sync::{Mutex, OnceLock};
use std::time::{Duration, Instant};

const KEEP_FOR: Duration = Duration::from_secs(600);

struct Cached {
    base_url: String,
    fetched: Instant,
    models: Vec<ModelInfo>,
}

fn cache() -> &'static Mutex<Option<Cached>> {
    static CACHE: OnceLock<Mutex<Option<Cached>>> = OnceLock::new();
    CACHE.get_or_init(|| Mutex::new(None))
}

pub fn cached_models(api: &Api, base_url: &str) -> Vec<ModelInfo> {
    if let Some(cached) = cache().lock().ok().and_then(|slot| slot.as_ref().filter(|c| c.base_url == base_url && c.fetched.elapsed() < KEEP_FOR).map(|c| c.models.clone())) {
        return cached;
    }
    let models = api.models().unwrap_or_default();
    if !models.is_empty() {
        if let Ok(mut slot) = cache().lock() {
            *slot = Some(Cached { base_url: base_url.to_string(), fetched: Instant::now(), models: models.clone() });
        }
    }
    models
}
