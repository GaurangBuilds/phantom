//! Phantom - 10x better Discord alternative
//! Tauri backend with overlay, auto-updater, P2P mesh, E2E encryption, and AI

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;
mod overlay;
mod p2p;
mod encryption;
mod ai;
mod database;
mod game_detection;

use std::sync::Arc;
use tauri::{
    menu::{Menu, MenuItem},
    tray::{TrayIconBuilder, TrayIconEvent},
    Manager, Runtime, WebviewWindowBuilder,
};
use tauri_plugin_updater::UpdaterExt;
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};
use tauri_plugin_sql::{Migration, MigrationKind};
use tauri_plugin_store::StoreExt;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default()
        .plugin(tauri_plugin_sql::Builder::new()
            .add_migrations("sqlite:phantom.db", vec![
                Migration {
                    version: 1,
                    description: "create_initial_tables",
                    sql: include_str!("../migrations/001_initial.sql"),
                    kind: MigrationKind::Up,
                },
                Migration {
                    version: 2,
                    description: "add_encryption_tables",
                    sql: include_str!("../migrations/002_encryption.sql"),
                    kind: MigrationKind::Up,
                },
                Migration {
                    version: 3,
                    description: "add_p2p_tables",
                    sql: include_str!("../migrations/003_p2p.sql"),
                    kind: MigrationKind::Up,
                },
                Migration {
                    version: 4,
                    description: "add_ai_tables",
                    sql: include_str!("../migrations/004_ai.sql"),
                    kind: MigrationKind::Up,
                },
                Migration {
                    version: 5,
                    description: "add_game_profiles",
                    sql: include_str!("../migrations/005_game_profiles.sql"),
                    kind: MigrationKind::Up,
                },
            ])
            .build())
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_global_shortcut::Builder::new()
            .with_handler(global_shortcut_handler)
            .build())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_window_state::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            // Overlay commands
            commands::overlay::show_overlay,
            commands::overlay::hide_overlay,
            commands::overlay::toggle_overlay,
            commands::overlay::set_overlay_position,
            commands::overlay::set_overlay_size,
            commands::overlay::set_overlay_click_through,
            commands::overlay::get_overlay_state,
            // Updater commands
            commands::updater::check_for_updates,
            commands::updater::install_update,
            commands::updater::get_update_status,
            // Shortcut commands
            commands::shortcuts::register_shortcut,
            commands::shortcuts::unregister_shortcut,
            commands::shortcuts::get_registered_shortcuts,
            // Game detection commands
            commands::game_detection::get_running_games,
            commands::game_detection::get_game_profile,
            commands::game_detection::save_game_profile,
            commands::game_detection::delete_game_profile,
            // Encryption commands
            commands::encryption::generate_key_pair,
            commands::encryption::encrypt_message,
            commands::encryption::decrypt_message,
            commands::encryption::rotate_keys,
            commands::encryption::backup_keys,
            // P2P commands
            commands::p2p::start_mesh,
            commands::p2p::stop_mesh,
            commands::p2p::get_peer_info,
            commands::p2p::connect_peer,
            commands::p2p::get_mesh_status,
            // AI commands
            commands::ai::load_model,
            commands::ai::run_inference,
            commands::ai::transcribe_audio,
            commands::ai::summarize_text,
            commands::ai::moderate_content,
            commands::ai::translate_text,
            // Database commands
            commands::database::execute_query,
            commands::database::execute_batch,
            commands::database::backup_database,
            // System commands
            commands::system::minimize_to_tray,
            commands::system::show_window,
            commands::system::set_startup,
            commands::system::get_system_info,
        ])
        .setup(|app| {
            // Initialize system tray
            setup_tray(app)?;

            // Register global shortcut for overlay toggle
            let handle = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                if let Err(e) = handle.global_shortcut().register("Ctrl+Shift+`").await {
                    tracing::error!("Failed to register global shortcut: {}", e);
                }
            });

            // Initialize database
            let db = app.state::<tauri_plugin_sql::SqlitePool>();
            tauri::async_runtime::block_on(async {
                if let Err(e) = database::init(db.inner().clone()).await {
                    tracing::error!("Database initialization failed: {}", e);
                }
            });

            // Initialize P2P mesh
            tauri::async_runtime::spawn(async {
                if let Err(e) = p2p::init().await {
                    tracing::error!("P2P initialization failed: {}", e);
                }
            });

            // Initialize encryption
            tauri::async_runtime::spawn(async {
                if let Err(e) = encryption::init().await {
                    tracing::error!("Encryption initialization failed: {}", e);
                }
            });

            // Initialize AI engine
            tauri::async_runtime::spawn(async {
                if let Err(e) = ai::init().await {
                    tracing::error!("AI initialization failed: {}", e);
                }
            });

            // Check for updates on startup
            let handle = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                if let Err(e) = check_for_updates_background(handle).await {
                    tracing::error!("Update check failed: {}", e);
                }
            });

            Ok(())
        })
        .on_window_event(|window, event| {
            match event {
                tauri::WindowEvent::CloseRequested { api, .. } => {
                    // Hide window instead of closing (minimize to tray)
                    window.hide().unwrap();
                    api.prevent_close();
                }
                tauri::WindowEvent::Focused(focused) => {
                    if focused {
                        window.emit("window-focused", ()).unwrap();
                    }
                }
                _ => {}
            }
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application");

    builder.run(|_app_handle, event| match event {
        tauri::RunEvent::ExitRequested { api, .. } => {
            api.prevent_exit();
        }
        _ => {}
    });
}

fn global_shortcut_handler<R: Runtime>(app: &tauri::AppHandle<R>, shortcut: &str, event: ShortcutState) {
    if shortcut == "Ctrl+Shift+`" && event == ShortcutState::Pressed {
        let _ = commands::overlay::toggle_overlay(app.clone());
    }
}

fn setup_tray<R: Runtime>(app: &tauri::AppHandle<R>) -> tauri::Result<()> {
    let show_item = MenuItem::with_id(app, "show", "Show Phantom", true, None::<&str>)?;
    let overlay_item = MenuItem::with_id(app, "overlay", "Toggle Overlay", true, None::<&str>)?;
    let settings_item = MenuItem::with_id(app, "settings", "Settings", true, None::<&str>)?;
    let quit_item = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;

    let menu = Menu::with_items(app, &[&show_item, &overlay_item, &settings_item, &quit_item])?;

    let _tray = TrayIconBuilder::with_id("main")
        .icon(app.default_window_icon().unwrap().clone())
        .menu(&menu)
        .show_menu_on_left_click(true)
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click { button: tauri::tray::MouseButton::Left, .. } = event {
                let app = tray.app_handle();
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
        })
        .build(app)?;

    Ok(())
}

async fn check_for_updates_background<R: Runtime>(app: tauri::AppHandle<R>) -> Result<(), Box<dyn std::error::Error>> {
    let updater = app.updater()?;
    if let Some(update) = updater.check().await? {
        if update.is_update_available() {
            let _ = app.emit("update-available", update.version);
        }
    }
    Ok(())
}

fn main() {
    run();
}