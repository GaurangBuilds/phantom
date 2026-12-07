// Encryption module (MLS + libsodium)

use mls::{
    ciphersuite::CipherSuite,
    credentials::CredentialType,
    group::{Group, GroupConfig, GroupId, MlsGroup},
    key_package::KeyPackage,
    messages::{Commit, Welcome},
};
use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::RwLock;

static MLS_GROUPS: once_cell::sync::Lazy<Arc<RwLock<HashMap<String, MlsGroup>>>> =
    once_cell::sync::Lazy::new(|| Arc::new(RwLock::new(HashMap::new())));

pub async fn init() -> Result<(), String> {
    // Initialize MLS library
    Ok(())
}

pub fn create_key_package(identity: &str) -> Result<KeyPackage, String> {
    let ciphersuite = CipherSuite::MLS_128_DHKEMX25519_AES128GCM_SHA256_Ed25519;
    let credential = mls::credentials::Credential::new(
        identity.as_bytes().to_vec(),
        CredentialType::Basic,
    );

    KeyPackage::new(
        &[ciphersuite],
        &credential,
        Vec::new(),
    ).map_err(|e| e.to_string())
}

pub fn create_group(
    creator_identity: &str,
    group_id: &str,
) -> Result<(MlsGroup, KeyPackage), String> {
    let ciphersuite = CipherSuite::MLS_128_DHKEMX25519_AES128GCM_SHA256_Ed25519;
    let config = GroupConfig::default();

    let key_package = create_key_package(creator_identity)?;

    let group = MlsGroup::new(
        GroupId::from_slice(group_id.as_bytes()),
        ciphersuite,
        config,
        key_package.clone(),
    ).map_err(|e| e.to_string())?;

    Ok((group, key_package))
}

pub fn encrypt_message(
    group_id: &str,
    sender_identity: &str,
    plaintext: &[u8],
) -> Result<Vec<u8>, String> {
    let mut groups = MLS_GROUPS.write();
    let group = groups.get_mut(group_id).ok_or("Group not found")?;

    let authenticated_data = b"phantom-message";
    let message = group
        .create_message(plaintext, authenticated_data)
        .map_err(|e| e.to_string())?;

    let encoded = message.to_bytes().map_err(|e| e.to_string())?;
    Ok(encoded)
}

pub fn decrypt_message(
    group_id: &str,
    ciphertext: &[u8],
) -> Result<Vec<u8>, String> {
    let mut groups = MLS_GROUPS.write();
    let group = groups.get_mut(group_id).ok_or("Group not found")?;

    let message = mls::messages::MlsMessageIn::from_bytes(ciphertext)
        .map_err(|e| e.to_string())?;

    let plaintext = group
        .decrypt_message(message)
        .map_err(|e| e.to_string())?;

    Ok(plaintext.into_bytes())
}

pub fn add_member(
    group_id: &str,
    key_package: KeyPackage,
) -> Result<Welcome, String> {
    let mut groups = MLS_GROUPS.write();
    let group = groups.get_mut(group_id).ok_or("Group not found")?;

    let (_, welcome, _) = group
        .add_members(&[key_package])
        .map_err(|e| e.to_string())?;

    Ok(welcome)
}

pub fn rotate_keys(group_id: &str) -> Result<Commit, String> {
    let mut groups = MLS_GROUPS.write();
    let group = groups.get_mut(group_id).ok_or("Group not found")?;

    let commit = group
        .rotate_keys()
        .map_err(|e| e.to_string())?;

    Ok(commit)
}

// libsodium-based file encryption (age/NaCl)
pub mod file_encryption {
    use age::{
        armor::ArmoredWriter,
        x25519::{Identity, Recipient},
        Encryptor, Decryptor,
    };
    use std::io::{Read, Write};

    pub fn encrypt_file(
        input: &[u8],
        recipients: &[Recipient],
    ) -> Result<Vec<u8>, String> {
        let encryptor = Encryptor::with_recipients(recipients.to_vec());
        let mut encrypted = Vec::new();
        {
            let mut writer = ArmoredWriter::wrap_output(&mut encrypted, age::Format::Binary)
                .map_err(|e| e.to_string())?;
            let mut enc = encryptor.wrap_output(&mut writer).map_err(|e| e.to_string())?;
            enc.write_all(input).map_err(|e| e.to_string())?;
            enc.finish().map_err(|e| e.to_string())?;
            writer.finish().map_err(|e| e.to_string())?;
        }
        Ok(encrypted)
    }

    pub fn decrypt_file(
        input: &[u8],
        identity: &Identity,
    ) -> Result<Vec<u8>, String> {
        let decryptor = Decryptor::new(input)
            .map_err(|e| e.to_string())?
            .decrypt(identity)
            .map_err(|e| e.to_string())?;

        let mut decrypted = Vec::new();
        decryptor.read_to_end(&mut decrypted).map_err(|e| e.to_string())?;
        Ok(decrypted)
    }
}