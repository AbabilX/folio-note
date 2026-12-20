use crate::Result;

pub trait Source {
    fn paths(&self) -> &[String];
    fn skipped(&self) -> usize;
    fn read(&mut self, path: &str) -> Result<Vec<u8>>;
}
