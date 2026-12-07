// Encryption commands (MLS + libsodium)

use tauri::{AppHandle, Manager};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Serialize, Deserialize)]
pub struct KeyPair {
    pub public_key: String,
    pub private_key: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct EncryptedMessage {
    pub ciphertext: String,
    pub nonce: String,
    pub epoch: u64,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct DecryptedMessage {
    pub plaintext: String,
    pub verified: bool,
}

#[tauri::command]
pub async fn generate_key_pair() -> Result<KeyPair, String> {
    // Generate X25519 key pair for encryption
    use x25519_dalek::{PublicKey, StaticSecret};
    use rand::rngs::OsRng;

    let secret = StaticSecret::random_from_rng(OsRng);
    let public = PublicKey::from(&secret);

    Ok(KeyPair {
        public_key: base64::encode(public.as_bytes()),
        private_key: base64::encode(secret.to_bytes()),
    })
}

#[tauri::command]
pub async fn encrypt_message(
    plaintext: String,
    recipient_public_key: String,
    epoch: u64,
) -> Result<EncryptedMessage, String> {
    // Use X25519 + ChaCha20Poly1305 for encryption
    use x25519_dalek::{PublicKey, StaticSecret};
    use chacha20poly1305::{
        aead::{Aead, KeyInit, OsRng},
        ChaCha20Poly1305, Nonce,
    };
    use rand::RngCore;
    use hkdf::Hkdf;
    use sha2::Sha256;

    let recipient_pk_bytes = base64::decode(&recipient_public_key)
        .map_err(|e| format!("Invalid public key: {}", e))?;
    let recipient_pk = PublicKey::from(<[u8; 32]>::try_from(recipient_pk_bytes.as_slice())
        .map_err(|_| "Invalid public key length")?);

    let ephemeral_secret = StaticSecret::random_from_rng(OsRng);
    let ephemeral_public = PublicKey::from(&ephemeral_secret);

    let shared_secret = ephemeral_secret.diffie_hellman(&recipient_pk);

    // Derive encryption key using HKDF
    let hk = Hkdf::<Sha256>::new(None, shared_secret.as_bytes());
    let mut key = [0u8; 32];
    hk.expand(b"phantom-encryption", &mut key)
        .map_err(|e| format!("Key derivation failed: {}", e))?;

    let cipher = ChaCha20Poly1305::new_from_slice(&key)
        .map_err(|e| format!("Cipher init failed: {}", e))?;

    let mut nonce_bytes = [0u8; 12];
    OsRng.fill_bytes(&mut nonce_bytes);
    let nonce = Nonce::from_slice(&nonce_bytes);

    let ciphertext = cipher.encrypt(nonce, plaintext.as_bytes())
        .map_err(|e| format!("Encryption failed: {}", e))?;

    // Combine ephemeral public key with ciphertext for the recipient to decrypt
    let mut full_ciphertext = Vec::new();
    full_ciphertext.extend_from_slice(ephemeral_public.as_bytes());
    full_ciphertext.extend_from_slice(&ciphertext);

    Ok(EncryptedMessage {
        ciphertext: base64::encode(full_ciphertext),
        nonce: base64::encode(nonce_bytes),
        epoch,
    })
}

#[tauri::command]
pub async fn decrypt_message(
    encrypted: EncryptedMessage,
    private_key: String,
) -> Result<DecryptedMessage, String> {
    use x25519_dalek::{PublicKey, StaticSecret};
    use chacha20poly1305::{
        aead::{Aead, KeyInit},
        ChaCha20Poly1305, Nonce,
    };
    use hkdf::Hkdf;
    use sha2::Sha256;

    let private_key_bytes = base64::decode(&private_key)
        .map_err(|e| format!("Invalid private key: {}", e))?;
    let secret = StaticSecret::from(<[u8; 32]>::try_from(private_key_bytes.as_slice())
        .map_err(|_| "Invalid private key length")?);

    let full_ciphertext = base64::decode(&encrypted.ciphertext)
        .map_err(|e| format!("Invalid ciphertext: {}", e))?;

    if full_ciphertext.len() < 32 {
        return Err("Ciphertext too short".to_string());
    }

    let (ephemeral_public_bytes, ciphertext) = full_ciphertext.split_at(32);
    let ephemeral_public = PublicKey::from(<[u8; 32]>::try_from(ephemeral_public_bytes)
        .map_err(|_| "Invalid ephemeral public key")?);

    let shared_secret = secret.diffie_hellman(&ephemeral_public);

    let hk = Hkdf::<Sha256>::new(None, shared_secret.as_bytes());
    let mut key = [0u8; 32];
    hk.expand(b"phantom-encryption", &mut key)
        .map_err(|e| format!("Key derivation failed: {}", e))?;

    let cipher = ChaCha20Poly1305::new_from_slice(&key)
        .map_err(|e| format!("Cipher init failed: {}", e))?;

    let nonce_bytes = base64::decode(&encrypted.nonce)
        .map_err(|e| format!("Invalid nonce: {}", e))?;
    let nonce = Nonce::from_slice(&nonce_bytes);

    let plaintext = cipher.decrypt(nonce, ciphertext)
        .map_err(|e| format!("Decryption failed: {}", e))?;

    Ok(DecryptedMessage {
        plaintext: String::from_utf8(plaintext).map_err(|e| format!("Invalid UTF-8: {}", e))?,
        verified: true,
    })
}

#[tauri::command]
pub async fn rotate_keys(app: AppHandle) -> Result<(), String> {
    let store = app.store("encryption_keys.json").map_err(|e| e.to_string())?;
    let mut keys: HashMap<String, serde_json::Value> = store
        .get("keys")
        .and_then(|v| serde_json::from_value(v.clone()).ok())
        .unwrap_or_default();

    // Generate new key pair
    let key_pair = generate_key_pair().await?;

    // Store with new epoch
    let epoch = keys.len() as u64 + 1;
    keys.insert(
        epoch.to_string(),
        serde_json::json!({
            "public_key": key_pair.public_key,
            "private_key": key_pair.private_key,
            "created_at": chrono::Utc::now().timestamp(),
        })
    );

    store.set("keys", serde_json::to_value(keys).map_err(|e| e.to_string())?)?;
    store.save().map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn backup_keys(app: AppHandle, password: String) -> Result<String, String> {
    use chacha20poly1305::{
        aead::{Aead, KeyInit},
        ChaCha20Poly1305, Nonce,
    };
    use hkdf::Hkdf;
    use sha2::Sha256;
    use rand::RngCore;

    let store = app.store("encryption_keys.json").map_err(|e| e.to_string())?;
    let keys: HashMap<String, serde_json::Value> = store
        .get("keys")
        .and_then(|v| serde_json::from_value(v.clone()).ok())
        .unwrap_or_default();

    let keys_json = serde_json::to_string(&keys).map_err(|e| e.to_string())?;

    // Derive key from password
    let hk = Hkdf::<Sha256>::new(None, password.as_bytes());
    let mut key = [0u8; 32];
    hk.expand(b"phantom-backup", &mut key)
        .map_err(|e| format!("Key derivation failed: {}", e))?;

    let cipher = ChaCha20Poly1305::new_from_slice(&key)
        .map_err(|e| format!("Cipher init failed: {}", e))?;

    let mut nonce_bytes = [0u8; 12];
    rand::rngs::OsRng.fill_bytes(&mut nonce_bytes);
    let nonce = Nonce::from_slice(&nonce_bytes);

    let ciphertext = cipher.encrypt(nonce, keys_json.as_bytes())
        .map_err(|e| format!("Encryption failed: {}", e))?;

    // Combine nonce + ciphertext
    let mut backup = Vec::new();
    backup.extend_from_slice(&nonce_bytes);
    backup.extend_from_slice(&ciphertext);

    Ok(base64::encode(backup))
}