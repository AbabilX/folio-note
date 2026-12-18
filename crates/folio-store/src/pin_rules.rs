use super::Result;

pub const PIN_LENGTH: usize = 4;
pub const FREE_ATTEMPTS: i64 = 4;
const WAITS_MS: [i64; 3] = [30_000, 60_000, 300_000];

pub fn check_pin_format(pin: &str) -> Result<()> {
    let only_digits = pin.bytes().all(|byte| byte.is_ascii_digit());
    if pin.len() != PIN_LENGTH || !only_digits {
        return Err("a PIN is exactly 4 digits".to_string());
    }
    Ok(())
}

pub fn wait_after_failures(failures: i64) -> i64 {
    if failures <= FREE_ATTEMPTS {
        return 0;
    }
    let step = (failures - FREE_ATTEMPTS - 1) as usize;
    WAITS_MS[step.min(WAITS_MS.len() - 1)]
}
