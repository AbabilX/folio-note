use std::collections::BTreeMap;
use std::time::Duration;

#[derive(Default)]
pub struct Stats {
    timings: BTreeMap<String, Vec<Duration>>,
    pub errors: Vec<String>,
    pub pages_created: usize,
    pub pages_trashed: usize,
}

impl Stats {
    pub fn record(&mut self, tool: &str, took: Duration) {
        self.timings.entry(tool.to_string()).or_default().push(took);
    }

    pub fn merge(&mut self, other: Stats) {
        for (tool, list) in other.timings {
            self.timings.entry(tool).or_default().extend(list);
        }
        self.errors.extend(other.errors);
        self.pages_created += other.pages_created;
        self.pages_trashed += other.pages_trashed;
    }

    pub fn total_calls(&self) -> usize {
        self.timings.values().map(Vec::len).sum()
    }

    pub fn report(&mut self) -> String {
        let mut lines = vec![format!("{:<16}{:>8}{:>10}{:>10}{:>10}", "tool", "calls", "p50 ms", "p95 ms", "p99 ms")];
        for (tool, list) in self.timings.iter_mut() {
            list.sort();
            lines.push(format!(
                "{:<16}{:>8}{:>10.1}{:>10.1}{:>10.1}",
                tool,
                list.len(),
                percentile(list, 50.0),
                percentile(list, 95.0),
                percentile(list, 99.0)
            ));
        }
        lines.join("\n")
    }
}

pub fn percentile(sorted: &[Duration], percent: f64) -> f64 {
    if sorted.is_empty() {
        return 0.0;
    }
    let index = ((percent / 100.0) * (sorted.len() - 1) as f64).round() as usize;
    sorted[index].as_secs_f64() * 1000.0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn percentile_picks_the_right_item() {
        let list: Vec<Duration> = (1..=100).map(Duration::from_millis).collect();
        assert_eq!(percentile(&list, 50.0), 51.0);
        assert_eq!(percentile(&list, 99.0), 99.0);
        assert_eq!(percentile(&[], 50.0), 0.0);
    }
}
