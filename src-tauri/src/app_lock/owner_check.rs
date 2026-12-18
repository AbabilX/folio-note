use std::sync::Mutex;
use std::time::{Duration, Instant};

const FRESH_FOR: Duration = Duration::from_secs(5 * 60);

#[derive(Default)]
pub struct OwnerCheck(Mutex<Option<Instant>>);

impl OwnerCheck {
    pub fn remember(&self) {
        if let Ok(mut passed_at) = self.0.lock() {
            *passed_at = Some(Instant::now());
        }
    }

    pub fn take_fresh(&self) -> bool {
        let Ok(mut passed_at) = self.0.lock() else {
            return false;
        };
        let fresh = passed_at.is_some_and(|time| time.elapsed() < FRESH_FOR);
        *passed_at = None;
        fresh
    }
}

#[cfg(test)]
mod tests {
    use super::OwnerCheck;

    #[test]
    fn a_check_is_used_only_once() {
        let check = OwnerCheck::default();
        assert!(!check.take_fresh());
        check.remember();
        assert!(check.take_fresh());
        assert!(!check.take_fresh());
    }
}
