// System commands

use tauri::{AppHandle, Manager, WebviewWindowBuilder};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Serialize, Deserialize)]
pub struct SystemInfo {
    pub os: String,
    pub arch: String,
    pub version: String,
    pub hostname: String,
    pub cpus: usize,
    pub total_memory: u64,
    pub available_memory: u64,
    pub uptime: u64,
}

#[tauri::command]
pub async fn minimize_to_tray(app: AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("main") {
        window.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
pub async fn show_window(app: AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("main") {
        window.show().map_err(|e| e.to_string())?;
        window.set_focus().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
pub async fn set_startup(app: AppHandle, enabled: bool) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        use winreg::enums::*;
        use winreg::RegKey;

        let hkcu = RegKey::predef(HKEY_CURRENT_USER);
        let run_key = hkcu
            .open_subkey_with_flags(r"Software\Microsoft\Windows\CurrentVersion\Run", KEY_WRITE)
            .map_err(|e| e.to_string())?;

        if enabled {
            let exe_path = std::env::current_exe().map_err(|e| e.to_string())?;
            run_key
                .set_value("Phantom", &exe_path.to_string_lossy().to_string())
                .map_err(|e| e.to_string())?;
        } else {
            let _ = run_key.delete_value("Phantom");
        }
    }

    #[cfg(target_os = "macos")]
    {
        use std::process::Command;
        let bundle_id = "com.phantom.app";
        if enabled {
            Command::new("launchctl")
                .args(["enable", &format!("gui/{}/{}", whoami::username().unwrap_or_default(), bundle_id)])
                .output()
                .map_err(|e| e.to_string())?;
        } else {
            Command::new("launchctl")
                .args(["disable", &format!("gui/{}/{}", whoami::username().unwrap_or_default(), bundle_id)])
                .output()
                .map_err(|e| e.to_string())?;
        }
    }

    #[cfg(target_os = "linux")]
    {
        use std::fs;
        let autostart_dir = dirs::config_dir()
            .ok_or("Config dir not found")?
            .join("autostart");
        let desktop_file = autostart_dir.join("phantom.desktop");

        if enabled {
            fs::create_dir_all(&autostart_dir).map_err(|e| e.to_string())?;
            let exe_path = std::env::current_exe().map_err(|e| e.to_string())?;
            let content = format!(
                r#"[Desktop Entry]
Type=Application
Name=Phantom
Exec={}
Hidden=false
NoDisplay=false
X-GNOME-Autostart-enabled=true
"#,
                exe_path.display()
            );
            fs::write(desktop_file, content).map_err(|e| e.to_string())?;
        } else {
            let _ = fs::remove_file(desktop_file);
        }
    }

    Ok(())
}

#[tauri::command]
pub async fn get_system_info() -> Result<SystemInfo, String> {
    use sysinfo::{System, SystemExt, CpuExt, ProcessExt};

    let mut sys = System::new_all();
    sys.refresh_all();

    Ok(SystemInfo {
        os: std::env::consts::OS.to_string(),
        arch: std::env::consts::ARCH.to_string(),
        version: env!("CARGO_PKG_VERSION").to_string(),
        hostname: whoami::fallback::hostname(),
        cpus: sys.cpus().len(),
        total_memory: sys.total_memory(),
        available_memory: sys.available_memory(),
        uptime: System::uptime(),
    })
}