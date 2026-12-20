const MILLIS_PER_MINUTE: i64 = 60_000;
const MILLIS_PER_HOUR: i64 = 60 * MILLIS_PER_MINUTE;
const MILLIS_PER_DAY: i64 = 24 * MILLIS_PER_HOUR;
const MAX_RELATIVE_DAYS: i64 = 9_999;

fn days_from_civil(year: i64, month: i64, day: i64) -> i64 {
    let year = if month <= 2 { year - 1 } else { year };
    let era = year.div_euclid(400);
    let year_of_era = year - era * 400;
    let day_of_year = (153 * ((month + 9) % 12) + 2) / 5 + day - 1;
    let day_of_era = year_of_era * 365 + year_of_era / 4 - year_of_era / 100 + day_of_year;
    era * 146_097 + day_of_era - 719_468
}

fn civil_from_days(days: i64) -> (i64, i64, i64) {
    let shifted = days + 719_468;
    let era = shifted.div_euclid(146_097);
    let day_of_era = shifted - era * 146_097;
    let year_of_era = (day_of_era - day_of_era / 1_460 + day_of_era / 36_524 - day_of_era / 146_096) / 365;
    let day_of_year = day_of_era - (365 * year_of_era + year_of_era / 4 - year_of_era / 100);
    let month_part = (5 * day_of_year + 2) / 153;
    let day = day_of_year - (153 * month_part + 2) / 5 + 1;
    let month = if month_part < 10 { month_part + 3 } else { month_part - 9 };
    let year = year_of_era + era * 400 + i64::from(month <= 2);
    (year, month, day)
}

pub fn local_offset_minutes(millis: i64) -> i64 {
    use chrono::{Local, Offset, TimeZone};
    Local.timestamp_millis_opt(millis).single().map_or(0, |moment| i64::from(moment.offset().fix().local_minus_utc() / 60))
}

pub fn offset_label(offset_minutes: i64) -> String {
    let sign = if offset_minutes < 0 { '-' } else { '+' };
    let size = offset_minutes.abs();
    format!("UTC{sign}{:02}:{:02}", size / 60, size % 60)
}

pub fn format_with_offset(millis: i64, offset_minutes: i64) -> String {
    let local = millis + offset_minutes * MILLIS_PER_MINUTE;
    let days = local.div_euclid(MILLIS_PER_DAY);
    let minutes = local.rem_euclid(MILLIS_PER_DAY) / MILLIS_PER_MINUTE;
    let (year, month, day) = civil_from_days(days);
    format!("{year:04}-{month:02}-{day:02} {:02}:{:02} ({})", minutes / 60, minutes % 60, offset_label(offset_minutes))
}

pub fn format_local(millis: i64) -> String {
    format_with_offset(millis, local_offset_minutes(millis))
}

fn number(text: &str, min: i64, max: i64) -> Option<i64> {
    if text.is_empty() || text.len() > 4 || !text.bytes().all(|byte| byte.is_ascii_digit()) {
        return None;
    }
    text.parse().ok().filter(|value| (min..=max).contains(value))
}

fn is_leap(year: i64) -> bool {
    (year % 4 == 0 && year % 100 != 0) || year % 400 == 0
}

fn days_in_month(year: i64, month: i64) -> i64 {
    match month {
        2 if is_leap(year) => 29,
        2 => 28,
        4 | 6 | 9 | 11 => 30,
        _ => 31,
    }
}

fn parse_date(text: &str) -> Option<i64> {
    let mut parts = text.split('-');
    let year = number(parts.next()?, 1970, 9999)?;
    let month = number(parts.next()?, 1, 12)?;
    let day = number(parts.next()?, 1, days_in_month(year, month))?;
    parts.next().is_none().then(|| days_from_civil(year, month, day) * MILLIS_PER_DAY)
}

fn parse_clock(text: &str) -> Option<i64> {
    let mut parts = text.split(':');
    let hours = number(parts.next()?, 0, 23)?;
    let minutes = number(parts.next()?, 0, 59)?;
    let seconds = parts.next().map_or(Some(0), |part| number(part, 0, 59))?;
    parts.next().is_none().then_some(hours * MILLIS_PER_HOUR + minutes * MILLIS_PER_MINUTE + seconds * 1000)
}

fn parse_relative(text: &str) -> Option<i64> {
    let unit = text.chars().last()?;
    let size = match unit {
        'm' => MILLIS_PER_MINUTE,
        'h' => MILLIS_PER_HOUR,
        'd' => MILLIS_PER_DAY,
        _ => return None,
    };
    let amount = number(&text[..text.len() - 1], 1, MAX_RELATIVE_DAYS)?;
    Some(amount * size)
}

pub fn parse_since(text: &str, now: i64) -> Result<i64, String> {
    let text = text.trim();
    let absolute = match text.split_once('T') {
        Some((date, clock)) => parse_date(date).zip(parse_clock(clock.trim_end_matches('Z'))).map(|(day, time)| day + time),
        None => parse_date(text),
    };
    if let Some(millis) = absolute {
        return Ok(millis);
    }
    parse_relative(text)
        .map(|span| (now - span).max(0))
        .ok_or_else(|| format!("since \"{text}\" is not understood; use 30m, 24h, 7d, 2026-12-01 or 2026-12-01T09:30:00Z"))
}

#[cfg(test)]
mod tests {
    use super::{format_with_offset, parse_since};

    #[test]
    fn formats_known_moments_in_local_time_with_the_offset() {
        assert_eq!(format_with_offset(0, 0), "1970-01-01 00:00 (UTC+00:00)");
        assert_eq!(format_with_offset(1_709_210_096_000, 480), "2024-02-29 20:34 (UTC+08:00)");
        assert_eq!(format_with_offset(1_709_210_096_000, -330), "2024-02-29 07:04 (UTC-05:30)");
        assert_eq!(format_with_offset(1_709_164_800_000, 360), "2024-02-29 06:00 (UTC+06:00)");
    }

    #[test]
    fn reads_dates_and_spans() {
        let now = 1_709_210_096_000;
        assert_eq!(parse_since("2024-02-29", now).unwrap(), 1_709_164_800_000);
        assert_eq!(parse_since("2024-02-29T12:34:56Z", now).unwrap(), 1_709_210_096_000);
        assert_eq!(parse_since("24h", now).unwrap(), now - 86_400_000);
        assert_eq!(parse_since("90m", now).unwrap(), now - 5_400_000);
        assert_eq!(parse_since("9999d", 1000).unwrap(), 0);
    }

    #[test]
    fn refuses_nonsense() {
        for bad in ["", "x", "5", "-5d", "5x", "2023-02-29", "2024-13-01", "2024-01-01T25:00", "1969-12-31", "0d", "99999d", "2024-01-01-01"] {
            assert!(parse_since(bad, 0).is_err(), "{bad}");
        }
    }
}
