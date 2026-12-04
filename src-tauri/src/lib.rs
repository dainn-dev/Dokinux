pub mod app_state;
pub mod buildx;
pub mod commands;
pub mod docker;
pub mod dto;
pub mod error;
pub mod services;
pub mod streams;

use std::path::Path;

use app_state::AppState;
use specta_typescript::Typescript;
use tauri::Manager;
use tauri_specta::{Builder, ErrorHandlingMode};

pub fn specta_builder() -> Builder<tauri::Wry> {
    Builder::<tauri::Wry>::new()
        .error_handling(ErrorHandlingMode::Result)
        .commands(tauri_specta::collect_commands![
            commands::app::get_app_metadata
        ])
}

pub fn export_bindings(
    builder: &Builder<tauri::Wry>,
    directory: &Path,
) -> Result<(), specta_typescript::Error> {
    builder.export(Typescript::default(), directory.join("bindings.ts"))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let ipc = specta_builder();

    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_store::Builder::default().build())
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .plugin(tauri_plugin_log::Builder::new().build())
        .manage(AppState)
        .invoke_handler(ipc.invoke_handler())
        .setup(move |app| {
            ipc.mount_events(app);
            Ok(())
        })
        .run(tauri::generate_context!())
        .unwrap_or_else(|_| {
            eprintln!("Dokinux could not start.");
            std::process::exit(1);
        });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn export_bindings_to_requested_directory() {
        let directory = std::env::var_os("DOKINUX_BINDINGS_DIR")
            .map(std::path::PathBuf::from)
            .unwrap_or_else(|| std::path::PathBuf::from("../src"));

        export_bindings(&specta_builder(), &directory).expect("test bindings export must succeed");
    }
}
