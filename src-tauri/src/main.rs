#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{WebviewUrl, WebviewWindowBuilder};

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let (endereco, esquema, host) = if cfg!(debug_assertions) {
                ("http://localhost:8080/login", "http", "localhost")
            } else {
                (
                    "https://agilcont-contabilidade.vercel.app/login",
                    "https",
                    "agilcont-contabilidade.vercel.app",
                )
            };
            let url = tauri::Url::parse(endereco)?;
            WebviewWindowBuilder::new(app, "main", WebviewUrl::External(url))
                .title("ÁgilConte")
                .inner_size(1360.0, 900.0)
                .min_inner_size(800.0, 600.0)
                .on_navigation(move |url| {
                    url.scheme() == esquema && url.host_str() == Some(host)
                })
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Falha ao iniciar o aplicativo desktop ÁgilConte.");
}
