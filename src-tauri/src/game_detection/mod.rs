// Game detection module

#[cfg(target_os = "windows")]
pub mod windows;

#[cfg(target_os = "linux")]
pub mod linux;

#[cfg(target_os = "macos")]
pub mod macos;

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

pub async fn get_running_games() -> Vec<GameInfo> {
    #[cfg(target_os = "windows")]
    {
        windows::get_running_games()
    }

    #[cfg(target_os = "linux")]
    {
        linux::get_running_games()
    }

    #[cfg(target_os = "macos")]
    {
        macos::get_running_games()
    }

    #[cfg(not(any(target_os = "windows", target_os = "linux", target_os = "macos")))]
    {
        Vec::new()
    }
}

pub fn is_known_game(exe: &str) -> bool {
    let known_games = [
        "minecraft", "valorant", "cs2", "csgo", "leagueoflegends",
        "overwatch", "apex", "fortnite", "roblox", "discord",
        "steam", "epicgameslauncher", "battle.net", "origin",
        "gog", "ubisoft", "ea", "riot", "blizzard",
    ];
    let exe_lower = exe.to_lowercase();
    known_games.iter().any(|g| exe_lower.contains(g))
}

pub fn get_game_display_name(exe: &str) -> String {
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