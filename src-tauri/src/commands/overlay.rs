// Overlay commands for in-game overlay

use tauri::{AppHandle, Emitter, Manager, WebviewWindowBuilder};
use tauri_plugin_global_shortcut::GlobalShortcutExt;

#[tauri::command]
pub async fn show_overlay(app: AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("overlay") {
        window.show().map_err(|e| e.to_string())?;
        window.set_focus().map_err(|e| e.to_string())?;
    } else {
        create_overlay_window(&app).await?;
    }
    Ok(())
}

#[tauri::command]
pub async fn hide_overlay(app: AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("overlay") {
        window.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
pub async fn toggle_overlay(app: AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("overlay") {
        if window.is_visible().unwrap_or(false) {
            window.hide().map_err(|e| e.to_string())?;
        } else {
            window.show().map_err(|e| e.to_string())?;
            window.set_focus().map_err(|e| e.to_string())?;
        }
    } else {
        create_overlay_window(&app).await?;
    }
    Ok(())
}

async fn create_overlay_window(app: &AppHandle) -> Result<(), String> {
    let window = WebviewWindowBuilder::new(
        app,
        "overlay",
        tauri::WebviewUrl::App("/overlay".into()),
    )
    .title("Phantom Overlay")
    .inner_size(400.0, 600.0)
    .decorations(false)
    .transparent(true)
    .always_on_top(true)
    .skip_taskbar(true)
    .resizable(true)
    .focused(true)
    .visible(true)
    .build()
    .map_err(|e| e.to_string())?;

    // Set click-through mode on Windows
    #[cfg(target_os = "windows")]
    {
        use tauri::WebviewWindowExt;
        let _ = window.set_ignore_cursor_events(true).map_err(|e| e.to_string());
    }

    Ok(())
}

#[tauri::command]
pub async fn set_overlay_position(app: AppHandle, x: f64, y: f64) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("overlay") {
        window.set_position(tauri::Position::Physical(tauri::PhysicalPosition { x, y }))
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
pub async fn set_overlay_size(app: AppHandle, width: f64, height: f64) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("overlay") {
        window.set_size(tauri::Size::Physical(tauri::PhysicalSize { width, height }))
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
pub async fn set_overlay_click_through(app: AppHandle, enabled: bool) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("overlay") {
        window.set_ignore_cursor_events(enabled).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
pub async fn get_overlay_state(app: AppHandle) -> Result<OverlayState, String> {
    let visible = app.get_webview_window("overlay")
        .map(|w| w.is_visible().unwrap_or(false))
        .unwrap_or(false);

    let position = app.get_webview_window("overlay")
        .and_then(|w| w.outer_position().ok())
        .map(|p| (p.x as f64, p.y as f64));

    let size = app.get_webview_window("overlay")
        .and_then(|w| w.outer_size().ok())
        .map(|s| (s.width as f64, s.height as f64));

    Ok(OverlayState {
        visible,
        position,
        size,
    })
}

#[derive(serde::Serialize)]
pub struct OverlayState {
    pub visible: bool,
    pub position: Option<(f64, f64)>,
    pub size: Option<(f64, f64)>,
}