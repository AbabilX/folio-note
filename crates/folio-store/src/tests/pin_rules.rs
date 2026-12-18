use crate::pin_rules::{check_pin_format, wait_after_failures};

#[test]
fn waits_start_at_the_fifth_wrong_pin_and_grow() {
    assert_eq!(wait_after_failures(4), 0);
    assert_eq!(wait_after_failures(5), 30_000);
    assert_eq!(wait_after_failures(6), 60_000);
    assert_eq!(wait_after_failures(7), 300_000);
    assert_eq!(wait_after_failures(50), 300_000);
}

#[test]
fn a_pin_is_exactly_four_ascii_digits() {
    assert!(check_pin_format("0123").is_ok());
    assert!(check_pin_format("012").is_err());
    assert!(check_pin_format("01234").is_err());
    assert!(check_pin_format("০১২৩").is_err());
    assert!(check_pin_format("12-4").is_err());
}
