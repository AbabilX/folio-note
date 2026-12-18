use sha2::{Digest, Sha256};

const BLOCK_SIZE: usize = 64;
const INNER_PAD: u8 = 0x36;
const OUTER_PAD: u8 = 0x5c;

pub type Hash = [u8; 32];

fn block_sized_key(key: &[u8]) -> [u8; BLOCK_SIZE] {
    let mut block = [0u8; BLOCK_SIZE];
    if key.len() > BLOCK_SIZE {
        block[..32].copy_from_slice(&Sha256::digest(key));
    } else {
        block[..key.len()].copy_from_slice(key);
    }
    block
}

fn padded(key: &[u8; BLOCK_SIZE], pad: u8) -> [u8; BLOCK_SIZE] {
    key.map(|byte| byte ^ pad)
}

pub fn hmac_sha256(key: &[u8], message: &[u8]) -> Hash {
    let key = block_sized_key(key);
    let inner = Sha256::new().chain_update(padded(&key, INNER_PAD)).chain_update(message).finalize();
    let outer = Sha256::new().chain_update(padded(&key, OUTER_PAD)).chain_update(inner).finalize();
    outer.into()
}

pub fn pbkdf2_sha256(password: &[u8], salt: &[u8], rounds: u32) -> Hash {
    let mut first_message = salt.to_vec();
    first_message.extend_from_slice(&1u32.to_be_bytes());
    let mut link = hmac_sha256(password, &first_message);
    let mut result = link;
    for _ in 1..rounds {
        link = hmac_sha256(password, &link);
        for (total, byte) in result.iter_mut().zip(link.iter()) {
            *total ^= byte;
        }
    }
    result
}

pub fn same_bytes(left: &[u8], right: &[u8]) -> bool {
    if left.len() != right.len() {
        return false;
    }
    let difference = left.iter().zip(right.iter()).fold(0u8, |found, (a, b)| found | (a ^ b));
    difference == 0
}
