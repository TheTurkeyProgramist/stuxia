use serde::Serialize;
use std::path::{Path, PathBuf};
use tauri::Manager;
use tauri_plugin_dialog::DialogExt;

// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

// ── Файли .turkey ─────────────────────────────────────────────────────────────
// Сторінка не читає довільні шляхи: лише файл, з яким запустили Стихію (подвійний клік),
// і файли .turkey всередині папок, які користувач сам вибрав у діалозі.
const MAX_TURKEY_BYTES: u64 = 40 * 1024 * 1024;
const MAX_LIBRARY_FILES: usize = 2000;
const MAX_DEPTH: usize = 4;

fn is_turkey(p: &Path) -> bool {
    p.extension()
        .map(|e| e.to_string_lossy().eq_ignore_ascii_case("turkey"))
        .unwrap_or(false)
}

fn read_limited(path: &Path) -> Result<tauri::ipc::Response, String> {
    let size = std::fs::metadata(path).map_err(|e| e.to_string())?.len();
    if size > MAX_TURKEY_BYTES {
        return Err("file too large".into());
    }
    let bytes = std::fs::read(path).map_err(|e| e.to_string())?;
    Ok(tauri::ipc::Response::new(bytes))
}

fn launch_turkey_path() -> Option<PathBuf> {
    std::env::args_os()
        .skip(1)
        .map(PathBuf::from)
        .find(|p| is_turkey(p) && p.is_file())
}

#[tauri::command]
fn opened_turkey_name() -> Option<String> {
    launch_turkey_path().and_then(|p| p.file_name().map(|n| n.to_string_lossy().into_owned()))
}

#[tauri::command]
fn opened_turkey_bytes() -> Result<tauri::ipc::Response, String> {
    let path = launch_turkey_path().ok_or("no .turkey file")?;
    read_limited(&path)
}

// ── Бібліотека-папки (лише десктоп) ───────────────────────────────────────────

fn folders_file(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_config_dir().map_err(|e| e.to_string())?;
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("turkey_folders.json"))
}

fn load_folders(app: &tauri::AppHandle) -> Vec<PathBuf> {
    folders_file(app)
        .ok()
        .and_then(|f| std::fs::read_to_string(f).ok())
        .and_then(|s| serde_json::from_str::<Vec<String>>(&s).ok())
        .unwrap_or_default()
        .into_iter()
        .map(PathBuf::from)
        .collect()
}

fn save_folders(app: &tauri::AppHandle, folders: &[PathBuf]) -> Result<(), String> {
    let list: Vec<String> = folders.iter().map(|p| p.to_string_lossy().into_owned()).collect();
    let json = serde_json::to_string_pretty(&list).map_err(|e| e.to_string())?;
    std::fs::write(folders_file(app)?, json).map_err(|e| e.to_string())
}

#[tauri::command]
fn turkey_folders(app: tauri::AppHandle) -> Vec<String> {
    load_folders(&app).iter().map(|p| p.to_string_lossy().into_owned()).collect()
}

#[tauri::command]
async fn pick_turkey_folder(app: tauri::AppHandle) -> Result<Vec<String>, String> {
    if let Some(picked) = app.dialog().file().blocking_pick_folder() {
        let path = picked.into_path().map_err(|e| e.to_string())?;
        let mut folders = load_folders(&app);
        if !folders.iter().any(|f| f == &path) {
            folders.push(path);
            save_folders(&app, &folders)?;
        }
    }
    Ok(turkey_folders(app))
}

#[tauri::command]
fn remove_turkey_folder(app: tauri::AppHandle, path: String) -> Result<Vec<String>, String> {
    let mut folders = load_folders(&app);
    folders.retain(|f| f.to_string_lossy() != path);
    save_folders(&app, &folders)?;
    Ok(turkey_folders(app))
}

#[derive(Serialize)]
struct TurkeyEntry {
    path: String,
    name: String,
    size: u64,
    modified: u64,
}

fn walk(dir: &Path, depth: usize, out: &mut Vec<TurkeyEntry>) {
    if depth > MAX_DEPTH || out.len() >= MAX_LIBRARY_FILES {
        return;
    }
    let Ok(entries) = std::fs::read_dir(dir) else { return };
    for entry in entries.flatten() {
        if out.len() >= MAX_LIBRARY_FILES {
            return;
        }
        let path = entry.path();
        let Ok(meta) = entry.metadata() else { continue };
        if meta.is_dir() {
            walk(&path, depth + 1, out);
        } else if meta.is_file() && is_turkey(&path) && meta.len() <= MAX_TURKEY_BYTES {
            let modified = meta
                .modified()
                .ok()
                .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                .map(|d| d.as_secs())
                .unwrap_or(0);
            out.push(TurkeyEntry {
                name: path.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default(),
                path: path.to_string_lossy().into_owned(),
                size: meta.len(),
                modified,
            });
        }
    }
}

#[tauri::command]
async fn list_turkey_files(app: tauri::AppHandle) -> Vec<TurkeyEntry> {
    let mut out = Vec::new();
    for folder in load_folders(&app) {
        walk(&folder, 0, &mut out);
    }
    out
}

#[tauri::command]
async fn read_turkey_file(app: tauri::AppHandle, path: String) -> Result<tauri::ipc::Response, String> {
    let file = std::fs::canonicalize(&path).map_err(|e| e.to_string())?;
    if !is_turkey(&file) {
        return Err("not a .turkey file".into());
    }
    let allowed = load_folders(&app)
        .iter()
        .filter_map(|f| std::fs::canonicalize(f).ok())
        .any(|f| file.starts_with(&f));
    if !allowed {
        return Err("file is outside the library folders".into());
    }
    read_limited(&file)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // Linux: WebKitGTK з DMA-BUF рендерером на NVIDIA / деяких Wayland дає біле або порожнє вікно.
    // Вимикаємо його, якщо користувач не задав змінну сам.
    #[cfg(target_os = "linux")]
    if std::env::var_os("WEBKIT_DISABLE_DMABUF_RENDERER").is_none() {
        std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1");
    }

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            greet,
            opened_turkey_name,
            opened_turkey_bytes,
            turkey_folders,
            pick_turkey_folder,
            remove_turkey_folder,
            list_turkey_files,
            read_turkey_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
