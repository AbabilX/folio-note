//! Signs ID tokens for the stand-in server. The key was made for these tests
//! and opens nothing.
use base64::Engine;
use base64::engine::general_purpose::{STANDARD, URL_SAFE_NO_PAD};
use ring::rand::SystemRandom;
use ring::rsa::{KeyPair, PublicKeyComponents};
use ring::signature::{KeyPair as _, RSA_PKCS1_SHA256};
use serde_json::{Value, json};

const TEST_ONLY_KEY: &[&str] = &[
    "MIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQC/+zmVC2g9YNFvv44OvrK+6KwH1cFPhpiAWGUjn0mBhKlfx5bG",
    "A+FDZQvNJLIQ9YrGFP57QcPubilqP2+ZICsxLYVqYDvfT8DenNEkK0OByj/7CA9o7bhTYhxZgDfMK3WNWCkd7Et1dL5uLyRznpl+",
    "CujrR+pPWlfnm9zV5ooOcj+76wYiKMfrfSI51OJhMi7/KAih/gsJAqwynDMJ9ttWG+MMjvT7KR2tUebE2EL1TBeIzs8GlAscT89O",
    "SYJeu4X09n1K2ydERvFha2v1ud9m0PESD0jy+cgI7eeSRjeEAdDJRbyQVIuxJ6yJ+Kb49jyJn+c6PEcTLVE9TIx91+NrAgMBAAEC",
    "ggEACl0zpJozDG03oULEFoOw/qFs+BdQEkz/2p3rB9tHiphw1FzgBNycwpin5HFAs62tyjfD7T+Fpk+IKNY33hpgeo0skKuVT97s",
    "WJg6qiszv8P9ZD3xJwb+VnILecF0Qa9u7yx9O8JP6I1e4m/lFeDQBH/uRxVgztvftv8xEtMZTOJB7xypCcXriDmua/ntCp6SeFp4",
    "Evma4xvWCQzm6IT7ESI0UHqremK72xEabGYuXnyYYXdYC7RCk4O8DPviIHXDmkXLIVpKVPhjq0QtRw3BtanURULtjtWt022PcHIL",
    "XuIPamtgGruIMurEDndoNpqR7QFuc4sKYd6EtOALVzsFcQKBgQD8cFRYhQWHPlOuh1hbDLm6r7oN1iRDfJ63/YeGE/h87AZDC4kl",
    "jkV49BnfIyOBQNBMNfGbCyNmNZhVNX/TvffEfT/jkRSZy3sFkYx7mB+5iH4gsTQDRRCYI5TXhmn4JybpxEQ7EHTJmCHZPRqV/GMx",
    "kJAKRprK7xT3vZS1ADYhzwKBgQDCsI5rKJK7rFm9YbXoGsHj9oHGTh3zM1azvsf62/P6sqOhQciZXtYq42f3mrdOUbfuxjiyrSCY",
    "wvMhesOrIUdxAPJEHdC0mSkSL67attDwgsCoNqhrCGmlUvDzP2qD4+o4dYla2ljRHZV023M3xPKEITHD/YIWV0JGcMIZ0o2XpQKB",
    "gFP2cLd4lxwiqOa18bdnBieH51RO04T24DvGQdtgrRev0W1fWuB477aJSkmjgF2vVxjiIFg3XjDSxrYgs0GUP+LE3gks6jM1MNfr",
    "T1SUhojJU1pAVlJ4GEriGtGMzZZSP2kldKRIlu+ugCOnZT5Z0gxcTux8C2RQHSNBlUKWrWqVAoGBAJSezQl2fpTvm83bQk795hdM",
    "vYKRbYGTJlOuhuC0ecpeBlV6b1TNNbalxF8a52XNMhj/jpavXNvgrlNXcPk5PV1BeK+RBxpmdRjh95wUxOllFwcSOn0Cfgtrhm5a",
    "cche+xTAfOszFWwFJmt/frQLD4rYADJ6Wo0NbZVyTGoD9nzVAoGBAObAKcGYgOW1VgyD4W9UYTsIXI0Wp/elLjU3VcqjQOirxean",
    "UvLGvQhzVRU6+hTU1JaVEYFATDoCFjwJo8UcfuGsc4/GpzKAA+Z51nC7dagjWiA0LDf3fjQXm3TVBI3EVfdGLtBjW4gkk/fqOljX",
    "tv8j8GpY218+E0noiovOVAf3",
];

fn key() -> KeyPair {
    KeyPair::from_pkcs8(&STANDARD.decode(TEST_ONLY_KEY.concat()).unwrap()).unwrap()
}

pub fn keys() -> Value {
    let public = PublicKeyComponents::<Vec<u8>>::from(key().public_key());
    json!({ "keys": [{ "kty": "RSA", "kid": "test-key", "use": "sig", "alg": "RS256", "n": URL_SAFE_NO_PAD.encode(public.n), "e": URL_SAFE_NO_PAD.encode(public.e) }] })
}

pub fn sign_with(header: Value, claims: &Value) -> String {
    let text = format!("{}.{}", URL_SAFE_NO_PAD.encode(header.to_string()), URL_SAFE_NO_PAD.encode(claims.to_string()));
    let key = key();
    let mut signature = vec![0; key.public().modulus_len()];
    key.sign(&RSA_PKCS1_SHA256, &SystemRandom::new(), text.as_bytes(), &mut signature).unwrap();
    format!("{text}.{}", URL_SAFE_NO_PAD.encode(signature))
}

pub fn sign(claims: &Value) -> String {
    sign_with(json!({ "alg": "RS256", "kid": "test-key", "typ": "JWT" }), claims)
}
