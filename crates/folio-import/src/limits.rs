use crate::Result;
use crate::paths::{PathCheck, check_path};

#[derive(Clone, Copy)]
pub struct Limits {
    pub max_file: u64,
    pub max_total: u64,
    pub max_entries: usize,
}

impl Limits {
    pub const DEFAULT: Limits = Limits { max_file: 200 * 1024 * 1024, max_total: 5 * 1024 * 1024 * 1024, max_entries: 50_000 };
}

#[derive(Default)]
pub struct Accepted {
    pub paths: Vec<String>,
    pub skipped: usize,
    total: u64,
    seen: usize,
}

impl Accepted {
    pub fn count_entry(&mut self, limits: &Limits) -> Result<()> {
        self.seen += 1;
        if self.seen > limits.max_entries {
            return Err(format!("this import holds more than {} items", limits.max_entries));
        }
        Ok(())
    }

    pub fn consider(&mut self, raw: &str, size: u64, limits: &Limits) -> Result<Option<String>> {
        let path = match check_path(raw) {
            PathCheck::Bad => return Err("this import holds an unsafe file path".to_string()),
            PathCheck::Hidden => return Ok(None),
            PathCheck::Ok(path) => path,
        };
        if size > limits.max_file {
            self.skipped += 1;
            return Ok(None);
        }
        self.total += size;
        if self.total > limits.max_total {
            return Err("this import is too big (max 5 GB)".to_string());
        }
        self.paths.push(path.clone());
        Ok(Some(path))
    }
}

pub fn read_capped(reader: impl std::io::Read, limits: &Limits, budget: &mut u64) -> Result<Vec<u8>> {
    let mut bytes = Vec::new();
    let mut limited = reader.take(limits.max_file + 1);
    std::io::Read::read_to_end(&mut limited, &mut bytes).map_err(|error| format!("could not read a file: {error}"))?;
    if bytes.len() as u64 > limits.max_file {
        return Err("a file is too big (max 200 MB)".to_string());
    }
    *budget = budget.checked_sub(bytes.len() as u64).ok_or("this import is too big (max 5 GB)")?;
    Ok(bytes)
}
