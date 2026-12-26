use std::io::{Read, Write};
use std::path::Path;

/// Writes a file that only this computer's user can read. The old one stays
/// whole until the new one is complete.
pub fn write(path: &Path, bytes: &[u8]) -> std::io::Result<()> {
    // Keeps the ending, so the agents' `attach_file` refuses this one too.
    let name = path.file_name().unwrap_or_default().to_string_lossy();
    let partial = path.with_file_name(format!("partial-{name}"));
    let _ = std::fs::remove_file(&partial);
    let mut options = std::fs::OpenOptions::new();
    options.write(true).create_new(true);
    // On Windows the user's own AppData folder already keeps others out.
    #[cfg(unix)]
    std::os::unix::fs::OpenOptionsExt::mode(&mut options, 0o600);
    let mut file = options.open(&partial)?;
    file.write_all(bytes)?;
    file.sync_all()?;
    std::fs::rename(&partial, path)
}

/// The whole file, or None when it is missing, unreadable or too big.
pub fn read(path: &Path, limit: u64) -> Option<Vec<u8>> {
    let mut bytes = Vec::new();
    std::fs::File::open(path).ok()?.take(limit + 1).read_to_end(&mut bytes).ok()?;
    (bytes.len() as u64 <= limit).then_some(bytes)
}
