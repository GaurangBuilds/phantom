// Windows game detection using Win32 API

use super::GameInfo;
use windows::Win32::Foundation::*;
use windows::Win32::System::Threading::*;
use windows::Win32::UI::WindowsAndMessaging::*;

pub fn get_running_games() -> Vec<GameInfo> {
    let mut games = Vec::new();

    unsafe {
        let mut processes = [0u32; 1024];
        let mut cb_needed = 0;

        if EnumProcesses(
            processes.as_mut_ptr(),
            std::mem::size_of_val(&processes) as u32,
            &mut cb_needed,
        ).is_ok() {
            let count = cb_needed as usize / std::mem::size_of::<u32>();

            for &pid in &processes[..count] {
                if pid == 0 {
                    continue;
                }

                if let Ok(handle) = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, FALSE, pid) {
                    let mut exe_name = [0u16; 260];
                    if GetModuleFileNameExW(handle, None, &mut exe_name) > 0 {
                        let exe_path = String::from_utf16_lossy(&exe_name);
                        let exe_name = exe_path
                            .split('\\')
                            .next_back()
                            .unwrap_or("")
                            .to_string();

                        if super::is_known_game(&exe_name) {
                            let window_title = get_window_title(pid);
                            let is_fullscreen = is_window_fullscreen(pid);

                            games.push(GameInfo {
                                name: super::get_game_display_name(&exe_name),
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

    games
}

fn get_window_title(pid: u32) -> Option<String> {
    unsafe {
        let mut found_title = None;

        EnumWindows(Some(EnumWindowsProc::new(move |hwnd, _| {
            let mut window_pid = 0;
            GetWindowThreadProcessId(hwnd, Some(&mut window_pid));
            if window_pid == pid {
                let mut title = [0u16; 512];
                if GetWindowTextW(hwnd, &mut title) > 0 {
                    found_title = Some(
                        String::from_utf16_lossy(&title)
                            .trim_end_matches('\0')
                            .to_string()
                    );
                }
                return FALSE;
            }
            TRUE
        })), LPARAM(0)).ok();

        found_title
    }
}

fn is_window_fullscreen(pid: u32) -> bool {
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