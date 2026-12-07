// Linux-specific overlay implementation (Wayland/X11)

use tauri::{AppHandle, Manager, WebviewWindowBuilder};

#[cfg(target_os = "linux")]
pub async fn create_overlay_window(app: &AppHandle) -> Result<(), String> {
    use wayland_client::{protocol::wl_surface, Connection, Dispatch, QueueHandle};
    use wayland_protocols::wlr::layer_shell::v1::client::{
        zwlr_layer_shell_v1, zwlr_layer_surface_v1,
    };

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

    // Try to use layer-shell protocol for Wayland
    if let Ok(conn) = Connection::connect_to_env() {
        // Layer shell implementation would go here
        // This requires wayland-client and wayland-protocols crates
    }

    Ok(())
}

#[cfg(target_os = "linux")]
pub fn set_click_through(_hwnd: u64, _enabled: bool) -> Result<(), String> {
    // X11 implementation would use XSetWindowAttributes
    Ok(())
}