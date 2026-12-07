// Global shortcut commands

use tauri::{AppHandle, Manager};
use tauri_plugin_global_shortcut::GlobalShortcutExt;

#[derive(serde::Serialize)]
pub struct ShortcutInfo {
    pub shortcut: String,
    pub action: String,
    pub enabled: bool,
}

#[tauri::command]
pub async fn register_shortcut(app: AppHandle, shortcut: String, action: String) -> Result<(), String> {
    app.global_shortcut()
        .register(&shortcut)
        .await
        .map_err(|e| e.to_string())?;

    // Store the shortcut-action mapping
    let store = app.store("shortcuts.json").map_err(|e| e.to_string())?;
    let mut shortcuts: serde_json::Value = store
        .get("shortcuts")
        .cloned()
        .unwrap_or(serde_json::json!({}));

    shortcuts[shortcut] = serde_json::json!({
        "action": action,
        "enabled": true
    });

    store.set("shortcuts", shortcuts).map_err(|e| e.to_string())?;
    store.save().map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn unregister_shortcut(app: AppHandle, shortcut: String) -> Result<(), String> {
    app.global_shortcut()
        .unregister(&shortcut)
        .await
        .map_err(|e| e.to_string())?;

    let store = app.store("shortcuts.json").map_err(|e| e.to_string())?;
    let mut shortcuts: serde_json::Value = store
        .get("shortcuts")
        .cloned()
        .unwrap_or(serde_json::json!({}));

    shortcuts.as_object_mut().and_then(|m| m.remove(&shortcut));
    store.set("shortcuts", shortcuts).map_err(|e| e.to_string())?;
    store.save().map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn get_registered_shortcuts(app: AppHandle) -> Result<Vec<ShortcutInfo>, String> {
    let store = app.store("shortcuts.json").map_err(|e| e.to_string())?;
    let shortcuts: serde_json::Value = store
        .get("shortcuts")
        .cloned()
        .unwrap_or(serde_json::json!({}));

    let mut result = Vec::new();
    for (shortcut, info) in shortcuts.as_object().unwrap_or(&serde_json::Map::new()) {
        result.push(ShortcutInfo {
            shortcut: shortcut.clone(),
            action: info["action"].as_str().unwrap_or("").to_string(),
            enabled: info["enabled"].as_bool().unwrap_or(false),
        });
    }

    Ok(result)
}