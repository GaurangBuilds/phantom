// Overlay module for in-game overlay

pub mod windows;
#[cfg(target_os = "linux")]
pub mod linux;

use tauri::{AppHandle, Manager, WebviewWindowBuilder};

pub async fn create_overlay_window(app: &AppHandle) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        windows::create_overlay_window(app).await
    }

    #[cfg(target_os = "linux")]
    {
        linux::create_overlay_window(app).await
    }

    #[cfg(target_os = "macos")]
    {
        Err("Overlay not supported on macOS".to_string())
    }
}

pub async fn set_click_through(app: &AppHandle, enabled: bool) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("overlay") {
        window.set_ignore_cursor_events(enabled).map_err(|e| e.to_string())?;
    }
    Ok(())
}