//! Live response-time statistics for the API.
//!
//! Every request under `/api` is timed from the moment it reaches the router
//! until its response is ready. The portal shows these numbers as a small,
//! honest demo of "predictable speed": they are measured, not simulated.

use std::{
    collections::VecDeque,
    sync::{
        Arc, Mutex,
        atomic::{AtomicU64, Ordering},
    },
    time::{Duration, Instant},
};

use axum::{
    Json,
    extract::{Request, State},
    middleware::Next,
    response::Response,
};
use serde::Serialize;

/// How many recent timings to keep for percentiles.
const WINDOW: usize = 500;
/// How many of the most recent timings to send for the sparkline.
const RECENT: usize = 40;

pub struct Stats {
    started: Instant,
    served: AtomicU64,
    recent: Mutex<VecDeque<Duration>>,
}

impl Stats {
    pub fn new() -> Self {
        Self {
            started: Instant::now(),
            served: AtomicU64::new(0),
            recent: Mutex::new(VecDeque::with_capacity(WINDOW)),
        }
    }

    fn record(&self, elapsed: Duration) {
        self.served.fetch_add(1, Ordering::Relaxed);
        let mut recent = self.recent.lock().unwrap_or_else(|p| p.into_inner());
        if recent.len() == WINDOW {
            recent.pop_front();
        }
        recent.push_back(elapsed);
    }
}

/// Middleware: time API requests and record them.
pub async fn track(State(stats): State<Arc<Stats>>, request: Request, next: Next) -> Response {
    let is_api = request.uri().path().starts_with("/api/");
    let start = Instant::now();
    let response = next.run(request).await;
    if is_api {
        stats.record(start.elapsed());
    }
    response
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Report {
    uptime_seconds: u64,
    requests_served: u64,
    /// Number of timings the percentiles below are based on.
    sample_size: usize,
    p50_micros: f64,
    p99_micros: f64,
    max_micros: f64,
    /// The most recent timings, oldest first.
    recent_micros: Vec<f64>,
}

pub async fn report(State(stats): State<Arc<Stats>>) -> Json<Report> {
    let timings: Vec<Duration> = {
        let recent = stats.recent.lock().unwrap_or_else(|p| p.into_inner());
        recent.iter().copied().collect()
    };

    let recent_micros = timings
        .iter()
        .skip(timings.len().saturating_sub(RECENT))
        .map(|d| micros(*d))
        .collect();

    let mut sorted = timings.clone();
    sorted.sort_unstable();

    Json(Report {
        uptime_seconds: stats.started.elapsed().as_secs(),
        requests_served: stats.served.load(Ordering::Relaxed),
        sample_size: sorted.len(),
        p50_micros: percentile(&sorted, 0.50),
        p99_micros: percentile(&sorted, 0.99),
        max_micros: sorted.last().map(|d| micros(*d)).unwrap_or(0.0),
        recent_micros,
    })
}

/// Nearest-rank percentile of an ascending list, in microseconds.
fn percentile(sorted: &[Duration], p: f64) -> f64 {
    if sorted.is_empty() {
        return 0.0;
    }
    let rank = (p * sorted.len() as f64).ceil() as usize;
    micros(sorted[rank.clamp(1, sorted.len()) - 1])
}

fn micros(d: Duration) -> f64 {
    (d.as_nanos() as f64 / 100.0).round() / 10.0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn percentile_uses_nearest_rank() {
        let sorted: Vec<Duration> = (1..=100).map(Duration::from_micros).collect();
        assert_eq!(percentile(&sorted, 0.50), 50.0);
        assert_eq!(percentile(&sorted, 0.99), 99.0);
        assert_eq!(percentile(&[], 0.99), 0.0);
    }

    #[test]
    fn window_keeps_only_recent_timings() {
        let stats = Stats::new();
        for i in 0..(WINDOW + 10) {
            stats.record(Duration::from_micros(i as u64));
        }
        assert_eq!(stats.served.load(Ordering::Relaxed), (WINDOW + 10) as u64);
        assert_eq!(stats.recent.lock().unwrap().len(), WINDOW);
    }
}
