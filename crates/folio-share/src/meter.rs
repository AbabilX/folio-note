use std::io::{Error, Read};
use std::sync::Mutex;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::time::{Duration, Instant};

const PAUSE: Duration = Duration::from_millis(100);

type Report = Box<dyn Fn(u64, u64) + Send + Sync>;

/// Counts the bytes that went over the wire, and stops them when the person
/// cancels.
pub struct Meter {
    cancelled: AtomicBool,
    done: AtomicU64,
    total: AtomicU64,
    reported: Mutex<Option<Instant>>,
    report: Report,
}

impl Meter {
    pub fn new(report: impl Fn(u64, u64) + Send + Sync + 'static) -> Self {
        Self { cancelled: AtomicBool::new(false), done: AtomicU64::new(0), total: AtomicU64::new(0), reported: Mutex::new(None), report: Box::new(report) }
    }

    pub fn cancel(&self) {
        self.cancelled.store(true, Ordering::SeqCst);
    }

    pub fn is_cancelled(&self) -> bool {
        self.cancelled.load(Ordering::SeqCst)
    }

    pub fn expect(&self, total: u64) {
        self.total.store(total, Ordering::SeqCst);
        self.tell(true);
    }

    pub fn done(&self) -> u64 {
        self.done.load(Ordering::SeqCst)
    }

    /// Back to an earlier count, when a part is sent again.
    pub fn set_done(&self, done: u64) {
        self.done.store(done, Ordering::SeqCst);
        self.tell(false);
    }

    fn tell(&self, now: bool) {
        let mut reported = self.reported.lock().unwrap_or_else(std::sync::PoisonError::into_inner);
        let (done, total) = (self.done(), self.total.load(Ordering::SeqCst));
        if now || done >= total || reported.is_none_or(|before| before.elapsed() >= PAUSE) {
            *reported = Some(Instant::now());
            (self.report)(done.min(total), total);
        }
    }

    pub fn count<R: Read>(&self, inner: R) -> Counted<'_, R> {
        Counted { inner, meter: self }
    }
}

pub struct Counted<'a, R> {
    inner: R,
    meter: &'a Meter,
}

impl<R: Read> Read for Counted<'_, R> {
    fn read(&mut self, buffer: &mut [u8]) -> std::io::Result<usize> {
        if self.meter.is_cancelled() {
            return Err(Error::other("cancelled"));
        }
        let read = self.inner.read(buffer)?;
        self.meter.set_done(self.meter.done() + read as u64);
        Ok(read)
    }
}
