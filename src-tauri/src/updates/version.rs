use std::cmp::Ordering;

#[derive(PartialEq, Eq, Debug)]
enum PreRelease {
    Number(u64),
    Word(String),
}

impl Ord for PreRelease {
    fn cmp(&self, other: &Self) -> Ordering {
        match (self, other) {
            (Self::Number(left), Self::Number(right)) => left.cmp(right),
            (Self::Word(left), Self::Word(right)) => left.cmp(right),
            (Self::Number(_), Self::Word(_)) => Ordering::Less,
            (Self::Word(_), Self::Number(_)) => Ordering::Greater,
        }
    }
}

impl PartialOrd for PreRelease {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}

#[derive(PartialEq, Eq, Debug)]
pub struct Version {
    numbers: [u64; 3],
    pre_release: Vec<PreRelease>,
}

fn parse_pre_release_part(part: &str) -> Option<PreRelease> {
    let plain = !part.is_empty() && part.chars().all(|c| c.is_ascii_alphanumeric() || c == '-');
    if !plain {
        return None;
    }
    if part.chars().all(|c| c.is_ascii_digit()) {
        return part.parse().ok().map(PreRelease::Number);
    }
    Some(PreRelease::Word(part.to_string()))
}

fn parse_numbers(text: &str) -> Option<[u64; 3]> {
    let parts: Vec<u64> = text
        .split('.')
        .map(|part| if part.chars().all(|c| c.is_ascii_digit()) { part.parse().ok() } else { None })
        .collect::<Option<_>>()?;
    parts.try_into().ok()
}

impl Version {
    pub fn parse(text: &str) -> Option<Version> {
        let (numbers, pre_release) = match text.split_once('-') {
            Some((numbers, pre_release)) => (numbers, pre_release.split('.').map(parse_pre_release_part).collect::<Option<_>>()?),
            None => (text, Vec::new()),
        };
        Some(Version { numbers: parse_numbers(numbers)?, pre_release })
    }
}

impl Ord for Version {
    fn cmp(&self, other: &Self) -> Ordering {
        self.numbers.cmp(&other.numbers).then_with(|| match (self.pre_release.is_empty(), other.pre_release.is_empty()) {
            (true, true) => Ordering::Equal,
            (true, false) => Ordering::Greater,
            (false, true) => Ordering::Less,
            (false, false) => self.pre_release.cmp(&other.pre_release),
        })
    }
}

impl PartialOrd for Version {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}
