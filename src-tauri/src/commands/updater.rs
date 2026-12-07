// Auto-updater commands

use tauri::{AppHandle, Emitter};
use tauri_plugin_updater::UpdaterExt;

#[derive(serde::Serialize)]
pub struct UpdateInfo {
    pub version: String,
    pub notes: String,
    pub pub_date: String,
    pub platform: String,
    pub url: String,
    pub signature: String,
}

#[derive(serde::Serialize)]
pub struct UpdateStatus {
    pub available: bool,
    pub current_version: String,
    pub latest_version: Option<String>,
    pub notes: Option<String>,
    pub download_url: Option<String>,
    pub error: Option<String>,
}

#[tauri::command]
pub async fn check_for_updates(app: AppHandle) -> Result<UpdateInfo, String> {
    let updater = app.updater().map_err(|e| e.to_string())?;
    let update = updater.check().await.map_err(|e| e.to_string())?;

    if let Some(update) = update {
        if update.is_update_available() {
            return Ok(UpdateInfo {
                version: update.version.clone(),
                notes: update.body.clone().unwrap_or_default(),
                pub_date: update.date.to_rfc3339(),
                platform: std::env::consts::OS.to_string(),
                url: update
                    .asset_url_for_platform(&tauri_plugin_updater::Platform::current())
                    .map_err(|e| e.to_string())?,
                signature: update.signature.clone().unwrap_or_default(),
            });
        }
    }

    Err("No update available".to_string())
}

#[tauri::command]
pub async fn install_update(app: AppHandle) -> Result<(), String> {
    let updater = app.updater().map_err(|e| e.to_string())?;
    let update = updater.check().await.map_err(|e| e.to_string())?;

    if let Some(update) = update {
        if update.is_update_available() {
            let _ = app.emit("update-download-started", ());
            update.download_and_install(
                |chunk_length, content_length| {
                    let progress = if content_length > 0 {
                        chunk_length as f64 / content_length as f64 * 100.0
                    } else {
                        0.0
                    };
                    let _ = app.emit("update-download-progress", progress);
                },
                || {
                    let _ = app.emit("update-install-complete", ());
                },
            )
            .await
            .map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}

#[tauri::command]
pub async fn get_update_status(app: AppHandle) -> Result<UpdateStatus, String> {
    let current_version = app.package_info().version.to_string();
    let updater = app.updater().map_err(|e| e.to_string())?;

    match updater.check().await {
        Ok(Some(update)) if update.is_update_available() => Ok(UpdateStatus {
            available: true,
            current_version,
            latest_version: Some(update.version),
            notes: update.body,
            download_url: update
                .asset_url_for_platform(&tauri_plugin_updater::Platform::current())
                .ok(),
            error: None,
        }),
        Ok(_) => Ok(UpdateStatus {
            available: false,
            current_version,
            latest_version: None,
            notes: None,
            download_url: None,
            error: None,
        }),
        Err(e) => Ok(UpdateStatus {
            available: false,
            current_version,
            latest_version: None,
            notes: None,
            download_url: None,
            error: Some(e.to_string()),
        }),
    }
}