# Under the Hood: why AI is moving to Rust

A small web portal for Rust beginners that explains why AI providers such as
OpenAI, Hugging Face, GitHub and xAI are building more of their infrastructure
in Rust. The content is adapted from the talk in `docs/transcript.txt`.

- Backend: [Axum](https://github.com/tokio-rs/axum) (Rust). Serves all content as a
  JSON API, scores the quiz, measures its own response times, and serves the built
  frontend.
- Frontend: React 19, TypeScript and Tailwind CSS 4, built with Vite.

## What is on the page

| Section | What it does |
| --- | --- |
| Hero | Interactive trace: follow one line of code (PyTorch, tiktoken or Candle) down through Python, C++, Rust and CUDA to the hardware. |
| Timeline | Who moved to Rust and when, from Hugging Face Tokenizers (2020) to xAI, X and GitHub Copilot. |
| Two layers | The research layer (Python) versus the systems layer (C++, now Rust). |
| The 70% problem | Memory-safety meters, a step-through use-after-free diagram, and the same bug in C++ and Rust with the real `rustc` error. |
| Four reasons | Predictable speed, real parallel threads, memory layout and SIMD, Python interop. Each has a small demo. |
| Toolbox | Twelve AI tools with Rust inside, filterable by job. |
| Glossary | Plain-English definitions with search. |
| Quiz | Six questions, checked by the Rust server. |
| Live stats | Real response times measured inside the Axum server. |

## Requirements

- Rust 1.85 or newer (the server uses the 2024 edition)
- Node.js 20.19 or newer (or 22.12 or newer) and npm

## Run it

Build the frontend once, then start the server:

```sh
cd web
npm install
npm run build

cd ../server
cargo run --release
```

Open http://127.0.0.1:3000.

## Develop

Run the two servers side by side. Vite reloads the page as you edit and forwards
every `/api` request to Axum.

```sh
# terminal 1
cd server
cargo run

# terminal 2
cd web
npm run dev
```

Open http://localhost:5173.

## Configuration

The server reads these environment variables:

| Variable | Default | Meaning |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Address to listen on. Use `0.0.0.0` to reach it from other machines. |
| `PORT` | `3000` | Port to listen on. |
| `STATIC_DIR` | `../web/dist` next to the server crate | Where the built frontend lives. |

## API

| Method and path | Returns |
| --- | --- |
| `GET /api/health` | Server status and version |
| `GET /api/traces` | The hero's code traces, layer by layer |
| `GET /api/timeline` | Timeline events |
| `GET /api/layers` | Research layer and systems layer |
| `GET /api/safety` | Memory-safety figures, code samples and compiler output |
| `GET /api/reasons` | The four reasons with code samples |
| `GET /api/toolbox` | Tools with Rust inside, and their categories |
| `GET /api/glossary` | Glossary terms |
| `GET /api/quiz` | Quiz questions, without answers |
| `POST /api/quiz/check` | Scores `{"answers": [1, 2, null, ...]}`, one entry per question |
| `GET /api/stats` | Live response-time statistics |

## Project layout

```
docs/transcript.txt     the source talk
server/                 Axum server
  src/main.rs           routes, static files, startup
  src/content.rs        all page content
  src/quiz.rs           quiz questions and server-side scoring
  src/stats.rs          response-time middleware and statistics
web/                    React app
  src/App.tsx           page layout
  src/components/       one file per section, demos in components/demos
  src/lib/api.ts        API types and data hooks
  src/index.css         Tailwind theme: colors, type scale
```

To change the wording on the page, edit `server/src/content.rs` and restart the
server. No frontend rebuild is needed.

## Checks

```sh
cd server && cargo test && cargo clippy --all-targets
cd web && npm run typecheck
```

## Notes on the content

- Transcription errors in the talk were corrected, for example PyO3, Polars,
  Ruff, uv, Qdrant, LanceDB, Pydantic, tiktoken and JAX.
- Timeline years are first public releases. Entries marked Recent are as
  reported in the talk.
- The latency and thread charts in the four reasons are labeled illustrations,
  not benchmarks. The numbers in the live stats panel are real measurements.
- The Rust compiler errors shown on the page are real output from `rustc`.
