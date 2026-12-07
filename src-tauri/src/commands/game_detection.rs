// Game detection commands

use tauri::{AppHandle, Manager};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Serialize, Deserialize)]
pub struct GameInfo {
    pub name: String,
    pub executable: String,
    pub pid: u32,
    pub window_title: Option<String>,
    pub is_fullscreen: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct GameProfile {
    pub id: String,
    pub game_executable: String,
    pub game_name: String,
    pub overlay_config: OverlayConfig,
    pub auto_detect: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct OverlayConfig {
    pub position: String,
    pub size: Size,
    pub opacity: f64,
    pub click_through: bool,
    pub show_voice: bool,
    pub show_text: bool,
    pub widgets: Vec<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct Size {
    pub width: f64,
    pub height: f64,
}

#[tauri::command]
pub async fn get_running_games() -> Result<Vec<GameInfo>, String> {
    let mut games = Vec::new();

    #[cfg(target_os = "windows")]
    {
        use windows::Win32::Foundation::*;
        use windows::Win32::System::Threading::*;
        use windows::Win32::UI::WindowsAndMessaging::*;

        unsafe {
            let mut processes = [0u32; 1024];
            let mut cb_needed = 0;
            if EnumProcesses(processes.as_mut_ptr(), std::mem::size_of_val(&processes) as u32, &mut cb_needed).is_ok() {
                let count = cb_needed as usize / std::mem::size_of::<u32>();
                for &pid in &processes[..count] {
                    if pid == 0 {
                        continue;
                    }
                    if let Ok(handle) = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, FALSE, pid) {
                        let mut exe_name = [0u16; 260];
                        if GetModuleFileNameExW(handle, None, &mut exe_name) > 0 {
                            let exe_path = String::from_utf16_lossy(&exe_name);
                            let exe_name = exe_path.split('\\').next_back().unwrap_or("").to_string();

                            // Check if it's a known game
                            if is_known_game(&exe_name) {
                                let window_title = get_window_title(pid);
                                let is_fullscreen = is_window_fullscreen(pid);

                                games.push(GameInfo {
                                    name: get_game_display_name(&exe_name),
                                    executable: exe_name,
                                    pid,
                                    window_title,
                                    is_fullscreen,
                                });
                            }
                        }
                        let _ = CloseHandle(handle);
                    }
                }
            }
        }
    }

    #[cfg(target_os = "linux")]
    {
        // Linux game detection via /proc and wmctrl
        if let Ok(entries) = std::fs::read_dir("/proc") {
            for entry in entries.flatten() {
                if let Ok(pid) = entry.file_name().to_string_lossy().parse::<u32>() {
                    let exe_path = format!("/proc/{}/exe", pid);
                    if let Ok(target) = std::fs::read_link(&exe_path) {
                        let exe_name = target
                            .file_name()
                            .and_then(|n| n.to_str())
                            .unwrap_or("")
                            .to_string();

                        if is_known_game(&exe_name) {
                            games.push(GameInfo {
                                name: get_game_display_name(&exe_name),
                                executable: exe_name,
                                pid,
                                window_title: None,
                                is_fullscreen: false,
                            });
                        }
                    }
                }
            }
        }
    }

    Ok(games)
}

fn is_known_game(exe: &str) -> bool {
    let known_games = [
        "minecraft", "valorant", "cs2", "csgo", "leagueoflegends",
        "overwatch", "apex", "fortnite", "roblox", "discord",
        "steam", "epicgameslauncher", "battle.net", "origin",
        "gog", "ubisoft", "ea", "riot", "blizzard",
    ];
    let exe_lower = exe.to_lowercase();
    known_games.iter().any(|g| exe_lower.contains(g))
}

fn get_game_display_name(exe: &str) -> String {
    let exe_lower = exe.to_lowercase();
    if exe_lower.contains("minecraft") { "Minecraft" }
    else if exe_lower.contains("valorant") { "VALORANT" }
    else if exe_lower.contains("cs2") || exe_lower.contains("csgo") { "Counter-Strike 2" }
    else if exe_lower.contains("leagueoflegends") { "League of Legends" }
    else if exe_lower.contains("overwatch") { "Overwatch 2" }
    else if exe_lower.contains("apex") { "Apex Legends" }
    else if exe_lower.contains("fortnite") { "Fortnite" }
    else if exe_lower.contains("roblox") { "Roblox" }
    else { exe }
}.to_string()

#[cfg(target_os = "windows")]
fn get_window_title(pid: u32) -> Option<String> {
    use windows::Win32::Foundation::*;
    use windows::Win32::UI::WindowsAndMessaging::*;

    unsafe {
        let mut title = [0u16; 512];
        let mut found_title = None;

        EnumWindows(Some(EnumWindowsProc::new(move |hwnd, _| {
            let mut window_pid = 0;
            GetWindowThreadProcessId(hwnd, Some(&mut window_pid));
            if window_pid == pid {
                if GetWindowTextW(hwnd, &mut title) > 0 {
                    found_title = Some(String::from_utf16_lossy(&title).trim_end_matches('\0').to_string());
                }
                return FALSE;
            }
            TRUE
        })), LPARAM(0)).ok();

        found_title
    }
}

#[cfg(target_os = "windows")]
fn is_window_fullscreen(pid: u32) -> bool {
    use windows::Win32::Foundation::*;
    use windows::Win32::UI::WindowsAndMessaging::*;

    unsafe {
        let mut result = false;
        EnumWindows(Some(EnumWindowsProc::new(move |hwnd, _| {
            let mut window_pid = 0;
            GetWindowThreadProcessId(hwnd, Some(&mut window_pid));
            if window_pid == pid {
                let mut rect = RECT::default();
                GetWindowRect(hwnd, &mut rect);
                let mut monitor_info = MONITORINFO {
                    cbSize: std::mem::size_of::<MONITORINFO>() as u32,
                    ..Default::default()
                };
                if let Ok(monitor) = MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST) {
                    GetMonitorInfoW(monitor, &mut monitor_info);
                    if rect.left == monitor_info.rcMonitor.left
                        && rect.top == monitor_info.rcMonitor.top
                        && rect.right == monitor_info.rcMonitor.right
                        && rect.bottom == monitor_info.rcMonitor.bottom
                    {
                        result = true;
                        return FALSE;
                    }
                }
            }
            TRUE
        })), LPARAM(0)).ok();
        result
    }
}

#[cfg(not(target_os = "windows"))]
fn get_window_title(_pid: u32) -> Option<String> {
    None
}

#[cfg(not(target_os = "windows"))]
fn is_window_fullscreen(_pid: u32) -> bool {
    false
}

#[tauri::command]
pub async fn get_game_profile(app: AppHandle, executable: String) -> Result<Option<GameProfile>, String> {
    let store = app.store("game_profiles.json").map_err(|e| e.to_string())?;
    let profiles: HashMap<String, GameProfile> = store
        .get("profiles")
        .and_then(|v| serde_json::from_value(v.clone()).ok())
        .unwrap_or_default();

    Ok(profiles.get(&executable).cloned())
}

#[tauri::command]
pub async fn save_game_profile(app: AppHandle, profile: GameProfile) -> Result<(), String> {
    let store = app.store("game_profiles.json").map_err(|e| e.to_string())?;
    let mut profiles: HashMap<String, GameProfile> = store
        .get("profiles")
        .and_then(|v| serde_json::from_value(v.clone()).ok())
        .unwrap_or_default();

    profiles.insert(profile.game_executable.clone(), profile);
    store.set("profiles", serde_json::to_value(profiles).map_err(|e| e.to_string())?)?;
    store.save().map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn delete_game_profile(app: AppHandle, executable: String) -> Result<(), String> {
    let store = app.store("game_profiles.json").map_err(|e| e.to_string())?;
    let mut profiles: HashMap<String, GameProfile> = store
        .get("profiles")
        .and_then(|v| serde_json::from_value(v.clone()).ok())
        .unwrap_or_default();

    profiles.remove(&executable);
    store.set("profiles", serde_json::to_value(profiles).map_err(|e| e.to_string())?)?;
    store.save().map_err(|e| e.to_string())?;

    Ok(())
}