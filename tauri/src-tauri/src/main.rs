// Hide the console window in release builds on Windows.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::sync::atomic::{AtomicU32, Ordering};
use std::time::Duration;
use tauri::AppHandle;

static COUNTER: AtomicU32 = AtomicU32::new(0);

fn safe_name(s: &str) -> String {
    let t: String = s
        .chars()
        .map(|c| if "\\/:*?\"<>|".contains(c) || c.is_control() { '_' } else { c })
        .collect();
    let t = t.trim().trim_matches('.').to_string();
    if t.is_empty() { "Report".into() } else { t }
}

/// Ask where to save, then render `html` to a real-text PDF with WebView2's own PDF writer
/// (the same engine as Edge "Save as PDF"; no printer driver involved).
/// Returns the saved path, or an empty string if the user cancelled.
#[tauri::command]
async fn save_pdf(app: AppHandle, html: String, title: String) -> Result<String, String> {
    let file = rfd::AsyncFileDialog::new()
        .set_title("Save PDF")
        .set_file_name(format!("{}.pdf", safe_name(&title)))
        .add_filter("PDF", &["pdf"])
        .save_file()
        .await;
    let Some(file) = file else { return Ok(String::new()) };
    let bytes = render_pdf(&app, &html).await?;
    std::fs::write(file.path(), bytes).map_err(|e| e.to_string())?;
    Ok(file.path().to_string_lossy().into_owned())
}

/// Save any file the page produces (ZIP, etc.): ask where, then write it.
#[tauri::command]
async fn save_file(name: String, data: String) -> Result<String, String> {
    use base64::Engine;
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(data)
        .map_err(|e| e.to_string())?;
    let ext = std::path::Path::new(&name)
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_string();
    let mut dlg = rfd::AsyncFileDialog::new().set_title("Save").set_file_name(&name);
    if !ext.is_empty() {
        dlg = dlg.add_filter(ext.to_uppercase(), &[ext.as_str()]);
    }
    let Some(f) = dlg.save_file().await else { return Ok(String::new()) };
    std::fs::write(f.path(), bytes).map_err(|e| e.to_string())?;
    Ok(f.path().to_string_lossy().into_owned())
}

#[cfg(not(windows))]
async fn render_pdf(_app: &AppHandle, _html: &str) -> Result<Vec<u8>, String> {
    Err("PDF export is only available on Windows".into())
}

#[cfg(windows)]
async fn render_pdf(app: &AppHandle, html: &str) -> Result<Vec<u8>, String> {
    use base64::Engine;
    use tauri::{WebviewUrl, WebviewWindowBuilder};

    let id = COUNTER.fetch_add(1, Ordering::SeqCst);
    let path = std::env::temp_dir().join(format!("amr-print-{}-{}.html", std::process::id(), id));
    std::fs::write(&path, html).map_err(|e| e.to_string())?;
    let url = tauri::Url::from_file_path(&path).map_err(|_| "bad temp path".to_string())?;

    // An off-screen helper window that loads the report page, only used to produce the PDF.
    let (load_tx, load_rx) = std::sync::mpsc::channel::<()>();
    let win = WebviewWindowBuilder::new(app, format!("printwin{}", id), WebviewUrl::External(url))
        .title("PDF")
        .inner_size(900.0, 1200.0)
        .position(-20000.0, -20000.0)
        .decorations(false)
        .skip_taskbar(true)
        .focused(false)
        .on_page_load(move |_w, p| {
            if matches!(p.event(), tauri::webview::PageLoadEvent::Finished) {
                let _ = load_tx.send(());
            }
        })
        .build()
        .map_err(|e| e.to_string())?;

    // Wait for the page to load, then give its layout script a moment to run.
    let loaded = tauri::async_runtime::spawn_blocking(move || {
        let ok = load_rx.recv_timeout(Duration::from_secs(30)).is_ok();
        std::thread::sleep(Duration::from_millis(900));
        ok
    })
    .await
    .map_err(|e| e.to_string())?;
    if !loaded {
        let _ = win.close();
        let _ = std::fs::remove_file(&path);
        return Err("The report page did not load".into());
    }

    let (tx, rx) = std::sync::mpsc::channel::<Result<String, String>>();
    let tx_call = tx.clone();
    win.with_webview(move |wv| unsafe {
        let core = match wv.controller().CoreWebView2() {
            Ok(c) => c,
            Err(e) => {
                let _ = tx_call.send(Err(e.to_string()));
                return;
            }
        };
        let tx_done = tx_call.clone();
        let handler = webview2_com::CallDevToolsProtocolMethodCompletedHandler::create(Box::new(
            move |err, result| {
                let _ = tx_done.send(match err {
                    Ok(()) => Ok(result),
                    Err(e) => Err(e.to_string()),
                });
                Ok(())
            },
        ));
        let method = windows_core::HSTRING::from("Page.printToPDF");
        let params = windows_core::HSTRING::from(r#"{"printBackground":true,"preferCSSPageSize":true}"#);
        if let Err(e) = core.CallDevToolsProtocolMethod(&method, &params, &handler) {
            let _ = tx_call.send(Err(e.to_string()));
        }
    })
    .map_err(|e| e.to_string())?;
    drop(tx);

    let res = tauri::async_runtime::spawn_blocking(move || rx.recv_timeout(Duration::from_secs(60)))
        .await
        .map_err(|e| e.to_string())?;
    let _ = win.close();
    let _ = std::fs::remove_file(&path);
    let json = res.map_err(|_| "PDF creation timed out".to_string())??;
    let v: serde_json::Value = serde_json::from_str(&json).map_err(|e| e.to_string())?;
    let data = v["data"].as_str().ok_or("The PDF engine returned no data")?;
    base64::engine::general_purpose::STANDARD
        .decode(data)
        .map_err(|e| e.to_string())
}

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![save_pdf, save_file])
        .run(tauri::generate_context!())
        .expect("AMR Plate Report failed to start");
}
