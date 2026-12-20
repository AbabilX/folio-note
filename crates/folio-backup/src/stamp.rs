use std::time::{SystemTime, UNIX_EPOCH};

const SECONDS_PER_DAY: i64 = 86_400;
pub const STAMP_LENGTH: usize = 17;

pub fn now_seconds() -> i64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|since| since.as_secs() as i64).unwrap_or(0)
}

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

pub fn stamp_text(seconds: i64) -> String {
    let (year, month, day) = civil_from_days(seconds.div_euclid(SECONDS_PER_DAY));
    let in_day = seconds.rem_euclid(SECONDS_PER_DAY);
    format!("{year:04}-{month:02}-{day:02}-{:02}{:02}{:02}", in_day / 3600, in_day % 3600 / 60, in_day % 60)
}

fn number(text: &str) -> Option<i64> {
    if text.is_empty() || !text.bytes().all(|byte| byte.is_ascii_digit()) {
        return None;
    }
    text.parse().ok()
}

pub fn parse_stamp(text: &str) -> Option<i64> {
    if text.len() != STAMP_LENGTH || !text.is_char_boundary(10) {
        return None;
    }
    let (date, time) = (&text[..10], &text[11..]);
    if text.as_bytes()[10] != b'-' || date.as_bytes()[4] != b'-' || date.as_bytes()[7] != b'-' {
        return None;
    }
    let (year, month, day) = (number(&date[..4])?, number(&date[5..7])?, number(&date[8..])?);
    let (hour, minute, second) = (number(&time[..2])?, number(&time[2..4])?, number(&time[4..])?);
    if !(1..=12).contains(&month) || !(1..=31).contains(&day) || hour > 23 || minute > 59 || second > 59 {
        return None;
    }
    Some(days_from_civil(year, month, day) * SECONDS_PER_DAY + hour * 3600 + minute * 60 + second)
}

#[cfg(test)]
mod tests {
    use super::{parse_stamp, stamp_text};

    #[test]
    fn writes_a_known_moment() {
        assert_eq!(stamp_text(0), "1970-01-01-000000");
        assert_eq!(stamp_text(1_782_039_045), "2026-06-21-105045");
    }

    #[test]
    fn reads_back_what_it_wrote() {
        for seconds in [0, 86_399, 951_782_400, 1_782_039_045, 4_102_444_799] {
            assert_eq!(parse_stamp(&stamp_text(seconds)), Some(seconds));
        }
    }

    #[test]
    fn refuses_odd_text() {
        for text in ["", "2026-06-21", "2026-13-21-103045", "2026-06-21-256045", "2026-06-21_103045", "20x6-06-21-103045", "২০২৬-06-21-103045"] {
            assert_eq!(parse_stamp(text), None, "{text}");
        }
    }
}
