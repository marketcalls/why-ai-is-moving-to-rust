//! Under the Hood: a small Axum server that explains why AI providers are
//! moving parts of their stack to Rust.
//!
//! It serves two things:
//! - a JSON API under `/api` with all of the portal's content, a quiz that is
//!   scored on the server, and live response-time statistics;
//! - the built React app (from `web/dist`) for every other path.

mod content;
mod quiz;
mod stats;

use std::{
    net::SocketAddr,
    path::{Path, PathBuf},
    sync::Arc,
};

use axum::{
    Json, Router,
    http::StatusCode,
    middleware,
    response::IntoResponse,
    routing::{get, post},
};
use serde_json::json;
use tower_http::{
    compression::CompressionLayer,
    services::{ServeDir, ServeFile},
};

use crate::stats::Stats;

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt().with_target(false).init();

    let stats = Arc::new(Stats::new());
    let static_dir = static_dir();
    let index_html = static_dir.join("index.html");

    if !index_html.exists() {
        tracing::warn!(
            "no frontend build found at {}. Run `npm run build` in the web folder, \
             or use the Vite dev server (npm run dev) on port 5173. The API still works.",
            static_dir.display()
        );
    }

    let app = Router::new()
        .nest("/api", api_routes())
        .fallback_service(ServeDir::new(&static_dir).fallback(ServeFile::new(&index_html)))
        // Inner layer: times each API request from arrival to response.
        .layer(middleware::from_fn_with_state(stats.clone(), stats::track))
        .layer(CompressionLayer::new())
        .with_state(stats);

    let addr = listen_addr();
    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .unwrap_or_else(|err| panic!("could not bind to {addr}: {err}"));

    tracing::info!("Under the Hood is running at http://{addr}");

    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await
        .expect("server error");
}

fn api_routes() -> Router<Arc<Stats>> {
    Router::new()
        .route("/health", get(health))
        .route("/traces", get(content::traces))
        .route("/timeline", get(content::timeline))
        .route("/layers", get(content::layers))
        .route("/safety", get(content::safety))
        .route("/reasons", get(content::reasons))
        .route("/toolbox", get(content::toolbox))
        .route("/glossary", get(content::glossary))
        .route("/quiz", get(quiz::questions))
        .route("/quiz/check", post(quiz::check))
        .route("/stats", get(stats::report))
        .fallback(api_not_found)
}

async fn health() -> Json<serde_json::Value> {
    Json(json!({
        "status": "ok",
        "server": "axum",
        "version": env!("CARGO_PKG_VERSION"),
    }))
}

async fn api_not_found() -> impl IntoResponse {
    (
        StatusCode::NOT_FOUND,
        Json(json!({ "error": "No API route matches this path. See /api/health for a quick check." })),
    )
}

/// Where the built frontend lives. `STATIC_DIR` overrides the default of
/// `../web/dist` next to this crate.
fn static_dir() -> PathBuf {
    match std::env::var_os("STATIC_DIR") {
        Some(dir) => PathBuf::from(dir),
        None => Path::new(env!("CARGO_MANIFEST_DIR")).join("..").join("web").join("dist"),
    }
}

/// `HOST` and `PORT` override the default of 127.0.0.1:3000.
fn listen_addr() -> SocketAddr {
    let host = std::env::var("HOST").unwrap_or_else(|_| "127.0.0.1".to_string());
    let port = std::env::var("PORT")
        .ok()
        .and_then(|p| p.parse::<u16>().ok())
        .unwrap_or(3000);
    format!("{host}:{port}")
        .parse()
        .unwrap_or_else(|_| panic!("HOST={host} and PORT={port} do not form a valid address"))
}

async fn shutdown_signal() {
    if tokio::signal::ctrl_c().await.is_ok() {
        tracing::info!("shutting down");
    }
}
