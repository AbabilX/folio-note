use super::pin_hash::{Hash, pbkdf2_sha256, same_bytes};
use super::pin_rules::{check_pin_format, wait_after_failures};
use super::{Result, Store, db_err};
use rusqlite::{OptionalExtension, params};
use serde::Serialize;

const SALT_BYTES: usize = 16;
const PIN_ROUNDS: u32 = if cfg!(test) { 1_000 } else { 210_000 };

#[derive(Debug, Clone, Serialize)]
pub struct LockStatus {
    pub enabled: bool,
    pub locked_until: i64,
    pub failed_attempts: i64,
}

#[derive(Debug, Clone, Serialize)]
pub struct PinCheck {
    pub ok: bool,
    pub locked_until: i64,
}

struct LockRow {
    salt: Vec<u8>,
    hash: Vec<u8>,
    rounds: u32,
    failed_attempts: i64,
    locked_until: i64,
}

fn new_salt() -> Result<[u8; SALT_BYTES]> {
    let mut salt = [0u8; SALT_BYTES];
    getrandom::fill(&mut salt).map_err(|error| format!("could not make a random salt: {error}"))?;
    Ok(salt)
}

fn hash_pin(pin: &str, salt: &[u8], rounds: u32) -> Hash {
    pbkdf2_sha256(pin.as_bytes(), salt, rounds)
}

impl Store {
    fn lock_row(&self) -> Result<Option<LockRow>> {
        self.conn
            .query_row(
                "SELECT salt, hash, rounds, failed_attempts, locked_until FROM app_lock WHERE id = 1",
                [],
                |row| {
                    Ok(LockRow {
                        salt: row.get(0)?,
                        hash: row.get(1)?,
                        rounds: row.get(2)?,
                        failed_attempts: row.get(3)?,
                        locked_until: row.get(4)?,
                    })
                },
            )
            .optional()
            .map_err(db_err)
    }

    pub fn lock_status(&self, now: i64) -> Result<LockStatus> {
        let Some(row) = self.lock_row()? else {
            return Ok(LockStatus { enabled: false, locked_until: 0, failed_attempts: 0 });
        };
        let locked_until = if row.locked_until > now { row.locked_until } else { 0 };
        Ok(LockStatus { enabled: true, locked_until, failed_attempts: row.failed_attempts })
    }

    pub fn verify_pin(&self, pin: &str, now: i64) -> Result<PinCheck> {
        check_pin_format(pin)?;
        let row = self.lock_row()?.ok_or_else(|| "the PIN lock is off".to_string())?;
        if row.locked_until > now {
            return Ok(PinCheck { ok: false, locked_until: row.locked_until });
        }
        let typed = hash_pin(pin, &row.salt, row.rounds);
        if same_bytes(&typed, &row.hash) {
            self.clear_failed_attempts()?;
            return Ok(PinCheck { ok: true, locked_until: 0 });
        }
        self.record_failure(row.failed_attempts + 1, now)
    }

    fn record_failure(&self, failures: i64, now: i64) -> Result<PinCheck> {
        let wait = wait_after_failures(failures);
        let locked_until = if wait > 0 { now + wait } else { 0 };
        self.conn
            .execute(
                "UPDATE app_lock SET failed_attempts = ?1, locked_until = ?2 WHERE id = 1",
                params![failures, locked_until],
            )
            .map_err(db_err)?;
        Ok(PinCheck { ok: false, locked_until })
    }

    pub fn clear_failed_attempts(&self) -> Result<()> {
        self.conn
            .execute("UPDATE app_lock SET failed_attempts = 0, locked_until = 0 WHERE id = 1", [])
            .map_err(db_err)?;
        Ok(())
    }

    pub fn set_pin(&self, old_pin: Option<&str>, new_pin: &str, now: i64) -> Result<PinCheck> {
        check_pin_format(new_pin)?;
        if self.lock_row()?.is_some() {
            let old_pin = old_pin.ok_or_else(|| "type your current PIN first".to_string())?;
            let check = self.verify_pin(old_pin, now)?;
            if !check.ok {
                return Ok(check);
            }
        }
        self.replace_pin_without_old(new_pin)?;
        Ok(PinCheck { ok: true, locked_until: 0 })
    }

    pub fn replace_pin_without_old(&self, new_pin: &str) -> Result<()> {
        check_pin_format(new_pin)?;
        let salt = new_salt()?;
        let hash = hash_pin(new_pin, &salt, PIN_ROUNDS);
        self.conn
            .execute(
                "INSERT INTO app_lock (id, salt, hash, rounds, failed_attempts, locked_until) VALUES (1, ?1, ?2, ?3, 0, 0)
                 ON CONFLICT (id) DO UPDATE SET salt = excluded.salt, hash = excluded.hash,
                 rounds = excluded.rounds, failed_attempts = 0, locked_until = 0",
                params![salt.as_slice(), hash.as_slice(), PIN_ROUNDS],
            )
            .map_err(db_err)?;
        Ok(())
    }

    pub fn disable_lock(&self, pin: &str, now: i64) -> Result<PinCheck> {
        let check = self.verify_pin(pin, now)?;
        if check.ok {
            self.remove_lock()?;
        }
        Ok(check)
    }

    pub fn remove_lock(&self) -> Result<()> {
        self.conn.execute("DELETE FROM app_lock WHERE id = 1", []).map_err(db_err)?;
        Ok(())
    }
}
