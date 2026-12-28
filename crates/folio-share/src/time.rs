fn number(text: Option<&str>) -> Option<i64> {
    text.filter(|text| !text.is_empty() && text.bytes().all(|byte| byte.is_ascii_digit()))?.parse().ok()
}

fn days_from_civil(year: i64, month: i64, day: i64) -> i64 {
    let year = if month <= 2 { year - 1 } else { year };
    let era = year.div_euclid(400);
    let year_of_era = year.rem_euclid(400);
    let day_of_year = (153 * ((month + 9) % 12) + 2) / 5 + day - 1;
    era * 146_097 + year_of_era * 365 + year_of_era / 4 - year_of_era / 100 + day_of_year - 719_468
}

/// The zone at the end: `Z`, `+06:00` or `-05:30`, in minutes.
fn zone_minutes(zone: &str) -> Option<i64> {
    if zone.eq_ignore_ascii_case("z") {
        return Some(0);
    }
    let sign = match zone.as_bytes().first()? {
        b'+' => 1,
        b'-' => -1,
        _ => return None,
    };
    let (hours, minutes) = zone.get(1..)?.split_once(':')?;
    Some(sign * (number(Some(hours))? * 60 + number(Some(minutes))?))
}

/// An RFC 3339 time as milliseconds since 1970. Parts of a second are dropped.
pub fn millis_of(text: &str) -> Option<i64> {
    let date = text.get(..10)?;
    let clock = text.get(11..19)?;
    if !matches!(text.as_bytes().get(10)?, b'T' | b't' | b' ') {
        return None;
    }
    let mut parts = date.split('-').map(|part| number(Some(part)));
    let (year, month, day) = (parts.next()??, parts.next()??, parts.next()??);
    let mut parts = clock.split(':').map(|part| number(Some(part)));
    let (hour, minute, second) = (parts.next()??, parts.next()??, parts.next()??);
    if !(1..=12).contains(&month) || !(1..=31).contains(&day) || hour > 23 || minute > 59 || second > 60 {
        return None;
    }
    let rest = text.get(19..)?;
    let zone = rest.strip_prefix('.').map(|part| part.trim_start_matches(|letter: char| letter.is_ascii_digit())).unwrap_or(rest);
    let minutes = days_from_civil(year, month, day) * 24 * 60 + hour * 60 + minute - zone_minutes(zone)?;
    Some((minutes * 60 + second) * 1000)
}

#[cfg(test)]
mod tests {
    use super::millis_of;

    #[test]
    fn reads_the_times_a_server_writes() {
        assert_eq!(millis_of("1970-01-01T00:00:00Z"), Some(0));
        assert_eq!(millis_of("2027-01-15T08:00:00Z"), Some(1_800_000_000_000));
        assert_eq!(millis_of("2027-01-15T14:00:00.123456789+06:00"), Some(1_800_000_000_000));
        assert_eq!(millis_of("2024-02-29T00:00:00-00:30"), Some(1_709_166_600_000));
        for text in ["", "2027-01-15", "2027-13-15T08:00:00Z", "2027-01-15T08:00:00", "2027-01-15T08:00:00+6", "yesterday at 8 o'clock", "২০২৭-01-15T08:00:00Z"] {
            assert_eq!(millis_of(text), None, "{text}");
        }
    }
}
