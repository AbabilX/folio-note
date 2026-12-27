use crate::resources::{Count, Peak};
use crate::stats::Stats;

pub struct Outcome {
    pub users: usize,
    pub turns: usize,
    pub people_seconds: f64,
    pub seconds: f64,
    pub before: Count,
    pub half_mb: usize,
    pub after: Count,
    pub peak: Peak,
    pub stats: Stats,
}

impl Outcome {
    pub fn report(&mut self) -> String {
        let mut lines = vec![
            format!("{} people in {:.1} s, everything in {:.1} s, {} replies asked for", self.users, self.people_seconds, self.seconds, self.turns),
            self.stats.report(),
            format!("before: {}", self.before.line()),
            format!("halfway: {} MB", self.half_mb),
            format!("after:  {}", self.after.line()),
            format!("peak: {} MB in this program, {} MB in {} folio-mcp, {} threads", self.peak.own_mb, self.peak.children_mb, self.peak.children, self.peak.threads),
        ];
        lines.extend(self.stats.errors.iter().take(40).map(|problem| format!("ERROR {problem}")));
        lines.push(format!("{} errors", self.stats.errors.len()));
        lines.join("\n")
    }
}
