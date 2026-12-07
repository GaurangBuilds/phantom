// Linux game detection

use super::GameInfo;

pub fn get_running_games() -> Vec<GameInfo> {
    let mut games = Vec::new();

    if let Ok(entries) = std::fs::read_dir("/proc") {
        for entry in entries.flatten() {
            let file_name = entry.file_name().to_string_lossy().to_string();
            if let Ok(pid) = file_name.parse::<u32>() {
                let exe_path = format!("/proc/{}/exe", pid);
                if let Ok(target) = std::fs::read_link(&exe_path) {
                    let exe_name = target
                        .file_name()
                        .and_then(|n| n.to_str())
                        .unwrap_or("")
                        .to_string();

                    if super::is_known_game(&exe_name) {
                        games.push(GameInfo {
                            name: super::get_game_display_name(&exe_name),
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

    games
}