// Стихія на робочому столі. Уся логіка — у web/main.js; тут лише плагіни:
//   single-instance — другий запуск (ярлик + автозапуск) не відкриває другу картку;
//   window-state    — картка лишається там, куди її перетягнули;
//   autostart       — пункт «Запускати разом із Windows» у меню трею.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri_plugin_window_state::StateFlags;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|_app, _args, _cwd| {}))
        .plugin(
            tauri_plugin_window_state::Builder::default()
                // Лише місце: розмір підганяє сама картка, а видимість — main.js після першого малювання
                .with_state_flags(StateFlags::POSITION)
                .build(),
        )
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .run(tauri::generate_context!())
        .expect("Стихія не запустилася");
}
