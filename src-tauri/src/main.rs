#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

#[derive(Debug, Serialize, Deserialize)]
struct NotePayload {
    title: String,
    content: String,
    current_path: Option<String>,
}

#[derive(Debug, Serialize)]
struct EntryInfo {
    name: String,
    path: String,
    is_dir: bool,
    modified_at: Option<u64>,
}

fn sanitize_note_name(note_name: &str) -> Result<String, String> {
    let sanitized = note_name.trim();
    if sanitized.is_empty() {
        return Err("Note name cannot be empty".into());
    }

    if sanitized.contains("..") || sanitized.contains('/') || sanitized.contains('\\') {
        return Err("Note name contains invalid path characters".into());
    }

    let invalid = ['<', '>', ':', '"', '|', '?', '*'];
    if sanitized.chars().any(|character| invalid.contains(&character)) {
        return Err("Note name contains invalid filename characters".into());
    }

    Ok(if sanitized.ends_with(".md") {
        sanitized.to_string()
    } else {
        format!("{sanitized}.md")
    })
}

fn markdown_path(vault_path: &str, note_name: &str) -> Result<PathBuf, String> {
    let file_name = sanitize_note_name(note_name)?;

    Ok(Path::new(vault_path).join(file_name))
}

#[tauri::command]
fn list_entries(vault_path: String) -> Result<Vec<EntryInfo>, String> {
    let entries = fs::read_dir(vault_path).map_err(|error| error.to_string())?;
    let mut items = Vec::new();

    for entry in entries {
        let entry = entry.map_err(|error| error.to_string())?;
        let path = entry.path();
        let modified_at = entry
            .metadata()
            .ok()
            .and_then(|metadata| metadata.modified().ok())
            .and_then(|modified| modified.duration_since(UNIX_EPOCH).ok())
            .map(|duration| duration.as_secs());
        items.push(EntryInfo {
            name: entry.file_name().to_string_lossy().to_string(),
            path: path.to_string_lossy().to_string(),
            is_dir: path.is_dir(),
            modified_at,
        });
    }

    items.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    Ok(items)
}

#[tauri::command]
fn load_note(path: String) -> Result<String, String> {
    fs::read_to_string(path).map_err(|error| error.to_string())
}

#[tauri::command]
fn save_note(vault_path: String, note_name: String, payload: NotePayload) -> Result<String, String> {
    fs::create_dir_all(&vault_path).map_err(|error| error.to_string())?;
    let path = markdown_path(&vault_path, &note_name)?;
    let content = if payload.content.starts_with('#') {
        payload.content
    } else {
        format!("# {}\n\n{}", payload.title, payload.content)
    };

    if let Some(current_path) = payload.current_path {
        let current = PathBuf::from(current_path);
        if current.exists() && current != path {
            fs::rename(&current, &path).map_err(|error| error.to_string())?;
        }
    }

    fs::write(&path, content).map_err(|error| error.to_string())?;
    Ok(path.to_string_lossy().to_string())
}

#[tauri::command]
fn create_note(vault_path: String, note_name: String) -> Result<String, String> {
    fs::create_dir_all(&vault_path).map_err(|error| error.to_string())?;
    let path = markdown_path(&vault_path, &note_name)?;
    if !path.exists() {
        let initial = format!("# {}\n\n", note_name);
        fs::write(&path, initial).map_err(|error| error.to_string())?;
    }
    Ok(path.to_string_lossy().to_string())
}

#[tauri::command]
fn choose_vault(app: tauri::AppHandle) -> Result<Option<String>, String> {
    let picked = tauri_plugin_dialog::DialogExt::dialog(&app)
        .file()
        .blocking_pick_folder();

    Ok(picked.map(|folder| folder.to_string()))
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let runtime_dir = std::env::current_dir()
                .unwrap_or_else(|_| std::env::temp_dir())
                .join(".obsi-runtime")
                .join("main-webview");

            fs::create_dir_all(&runtime_dir)?;

            tauri::WebviewWindowBuilder::new(
                app,
                "main",
                tauri::WebviewUrl::App("index.html".into()),
            )
            .title("Obsi")
            .inner_size(1480.0, 920.0)
            .min_inner_size(1100.0, 720.0)
            .resizable(true)
            .data_directory(runtime_dir)
            .build()?;

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            choose_vault,
            create_note,
            list_entries,
            load_note,
            save_note
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_dir(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("obsi-test-{}-{}", name, std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn sanitize_note_name_rejects_invalid_paths() {
        assert!(sanitize_note_name("../evil").is_err());
        assert!(sanitize_note_name("bad/name").is_err());
        assert!(sanitize_note_name("bad*name").is_err());
    }

    #[test]
    fn sanitize_note_name_adds_markdown_extension() {
        assert_eq!(sanitize_note_name("note").unwrap(), "note.md");
        assert_eq!(sanitize_note_name("note.md").unwrap(), "note.md");
    }

    #[test]
    fn save_note_renames_existing_file() {
        let vault = temp_dir("rename");
        let original = vault.join("Old.md");
        fs::write(&original, "# Old\n\ncontent").unwrap();

        let result = save_note(
            vault.to_string_lossy().to_string(),
            "New".into(),
            NotePayload {
                title: "New".into(),
                content: "# New\n\nupdated".into(),
                current_path: Some(original.to_string_lossy().to_string()),
            },
        )
        .unwrap();

        assert!(!original.exists());
        assert!(vault.join("New.md").exists());
        assert!(result.ends_with("New.md"));
    }

    #[test]
    fn create_note_creates_markdown_file() {
        let vault = temp_dir("create");
        let result = create_note(vault.to_string_lossy().to_string(), "Welcome".into()).unwrap();
        assert!(PathBuf::from(result).exists());
    }
}
