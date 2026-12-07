// Windows-specific overlay implementation using DWM API

use tauri::{AppHandle, Manager, WebviewWindowBuilder};
use windows::Win32::Foundation::*;
use windows::Win32::Graphics::Dwm::*;
use windows::Win32::UI::WindowsAndMessaging::*;

pub async fn create_overlay_window(app: &AppHandle) -> Result<(), String> {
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

    // Enable DWM blur behind for glass effect
    unsafe {
        let hwnd = window.hwnd().map_err(|e| e.to_string())? as HWND;

        // Enable blur behind
        let mut blur = DWM_BLURBEHIND {
            dwFlags: DWM_BB_ENABLE | DWM_BB_BLURREGION,
            fEnable: TRUE,
            hRgnBlur: None,
            fTransitionOnMaximized: FALSE,
        };
        DwmEnableBlurBehindWindow(hwnd, &blur).ok();

        // Set window as non-activating (don't steal focus)
        let ex_style = GetWindowLongW(hwnd, GWL_EXSTYLE);
        SetWindowLongW(
            hwnd,
            GWL_EXSTYLE,
            ex_style | WS_EX_LAYERED | WS_EX_TRANSPARENT | WS_EX_NOACTIVATE | WS_EX_TOPMOST,
        );

        // Set opacity
        SetLayeredWindowAttributes(hwnd, COLORREF(0), 255, LWA_ALPHA).ok();
    }

    Ok(())
}

pub fn set_click_through(hwnd: HWND, enabled: bool) -> Result<(), String> {
    unsafe {
        let ex_style = GetWindowLongW(hwnd, GWL_EXSTYLE);
        if enabled {
            SetWindowLongW(
                hwnd,
                GWL_EXSTYLE,
                ex_style | WS_EX_TRANSPARENT | WS_EX_LAYERED,
            );
        } else {
            SetWindowLongW(
                hwnd,
                GWL_EXSTYLE,
                ex_style & !(WS_EX_TRANSPARENT),
            );
        }
        Ok(())
    }
}

pub fn set_overlay_position(hwnd: HWND, x: i32, y: i32) -> Result<(), String> {
    unsafe {
        SetWindowPos(
            hwnd,
            HWND_TOPMOST,
            x,
            y,
            0,
            0,
            SWP_NOSIZE | SWP_NOACTIVATE,
        ).map_err(|e| e.to_string())?;
        Ok(())
    }
}