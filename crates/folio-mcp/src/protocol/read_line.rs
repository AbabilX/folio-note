use std::io::{self, BufRead};

pub enum Incoming {
    Line(Vec<u8>),
    TooLong,
    Closed,
}

pub fn next_line(reader: &mut impl BufRead, max_bytes: usize) -> io::Result<Incoming> {
    let mut line = Vec::new();
    let mut too_long = false;
    loop {
        let available = reader.fill_buf()?;
        if available.is_empty() {
            return Ok(finish(line, too_long, true));
        }
        let newline = available.iter().position(|byte| *byte == b'\n');
        let taken = newline.map_or(available.len(), |index| index + 1);
        if !too_long {
            line.extend_from_slice(&available[..taken]);
            if line.len() > max_bytes + 1 {
                too_long = true;
                line = Vec::new();
            }
        }
        reader.consume(taken);
        if newline.is_some() {
            return Ok(finish(line, too_long, false));
        }
    }
}

fn finish(mut line: Vec<u8>, too_long: bool, at_end: bool) -> Incoming {
    if too_long {
        return Incoming::TooLong;
    }
    if at_end && line.is_empty() {
        return Incoming::Closed;
    }
    while line.last().is_some_and(|byte| *byte == b'\n' || *byte == b'\r') {
        line.pop();
    }
    Incoming::Line(line)
}

#[cfg(test)]
mod tests {
    use super::{Incoming, next_line};
    use std::io::{BufReader, Cursor};

    fn read_all(input: &str, max: usize) -> Vec<String> {
        let mut reader = BufReader::with_capacity(4, Cursor::new(input.as_bytes().to_vec()));
        let mut seen = Vec::new();
        loop {
            match next_line(&mut reader, max).unwrap() {
                Incoming::Line(bytes) => seen.push(String::from_utf8(bytes).unwrap()),
                Incoming::TooLong => seen.push("TOO LONG".into()),
                Incoming::Closed => return seen,
            }
        }
    }

    #[test]
    fn splits_lines_and_trims_endings() {
        assert_eq!(read_all("one\r\ntwo\nlast", 100), vec!["one", "two", "last"]);
    }

    #[test]
    fn long_line_is_skipped_whole() {
        assert_eq!(read_all("short\nabcdefghijkl\nok\n", 5), vec!["short", "TOO LONG", "ok"]);
    }
}
