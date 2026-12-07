//! All of the portal's written content, served as JSON.
//!
//! The material follows the talk in `docs/transcript.txt`, rewritten in plain
//! English for people who are new to Rust.

use axum::Json;
use serde::Serialize;

// ---------------------------------------------------------------------------
// Shared types
// ---------------------------------------------------------------------------

/// A layer of the AI stack. The frontend gives each one a fixed color.
#[derive(Serialize, Clone, Copy)]
#[serde(rename_all = "lowercase")]
pub enum Layer {
    Python,
    Cpp,
    Rust,
    Cuda,
    /// Hardware: a GPU.
    Gpu,
    /// Hardware: a CPU.
    Cpu,
}

#[derive(Serialize, Clone, Copy)]
#[serde(rename_all = "lowercase")]
pub enum Lang {
    Rust,
    Python,
    Cpp,
    Shell,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CodeSample {
    language: Lang,
    filename: &'static str,
    caption: &'static str,
    code: &'static str,
}

// ---------------------------------------------------------------------------
// Traces: follow one line of code down the stack
// ---------------------------------------------------------------------------

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Trace {
    id: &'static str,
    label: &'static str,
    summary: &'static str,
    steps: &'static [Step],
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Step {
    layer: Layer,
    title: &'static str,
    code: Option<&'static str>,
    text: &'static str,
}

const TRACES: &[Trace] = &[
    Trace {
        id: "pytorch",
        label: "PyTorch matmul",
        summary: "Today: Python on top, C++ and CUDA doing the work.",
        steps: &[
            Step {
                layer: Layer::Python,
                title: "Your Python code",
                code: Some("c = torch.matmul(a, b)"),
                text: "This is the line you write. Python reads it and hands the job straight to PyTorch. Python itself does almost none of the math.",
            },
            Step {
                layer: Layer::Cpp,
                title: "PyTorch's C++ core",
                code: Some("at::matmul(a, b)"),
                text: "PyTorch's engine, a library called ATen, is written in C++. It checks the shapes of a and b, picks the best routine for your hardware and launches it.",
            },
            Step {
                layer: Layer::Cuda,
                title: "A CUDA kernel",
                code: Some("gemm<<<grid, block>>>(a, b, c)"),
                text: "A kernel is a small program that runs on the GPU. Thousands of GPU threads each work out one piece of the answer at the same time.",
            },
            Step {
                layer: Layer::Gpu,
                title: "The GPU",
                code: None,
                text: "This is where the heavy math really happens. Python was the steering wheel. C++ and CUDA were the engine.",
            },
        ],
    },
    Trace {
        id: "tiktoken",
        label: "tiktoken encode",
        summary: "Already here: Python on top, Rust underneath.",
        steps: &[
            Step {
                layer: Layer::Python,
                title: "Your Python code",
                code: Some("tokens = enc.encode(\"Hello, Rust!\")"),
                text: "You call OpenAI's tiktoken from Python like any other library. Nothing on this line looks like Rust.",
            },
            Step {
                layer: Layer::Rust,
                title: "tiktoken's Rust core",
                code: Some("core_bpe.encode(text)"),
                text: "The real work happens in Rust: splitting the text and merging the pieces into token ids. A library called PyO3 connects the two languages.",
            },
            Step {
                layer: Layer::Cpu,
                title: "Your CPU",
                code: None,
                text: "Tokenizing runs on the CPU, and every request to a language model starts here. Most Python users never know Rust was involved.",
            },
        ],
    },
    Trace {
        id: "candle",
        label: "Candle matmul",
        summary: "Where things are heading: Rust from top to bottom.",
        steps: &[
            Step {
                layer: Layer::Rust,
                title: "Your Rust code",
                code: Some("let c = a.matmul(&b)?;"),
                text: "With Hugging Face's Candle you can skip Python entirely. That suits servers and small programs that should not need a Python runtime.",
            },
            Step {
                layer: Layer::Rust,
                title: "Candle's engine",
                code: Some("Tensor::matmul(&self, rhs)"),
                text: "Candle checks the shapes, picks a backend for your hardware and launches the work. This is the job C++ does inside PyTorch.",
            },
            Step {
                layer: Layer::Cuda,
                title: "A CUDA kernel",
                code: Some("cublas gemm"),
                text: "On an NVIDIA GPU, Candle hands the multiply to CUDA, the same kind of GPU code PyTorch uses.",
            },
            Step {
                layer: Layer::Gpu,
                title: "The GPU",
                code: None,
                text: "The math still happens on the GPU. What changed is the engine above it: Rust instead of C++.",
            },
        ],
    },
];

pub async fn traces() -> Json<&'static [Trace]> {
    Json(TRACES)
}

// ---------------------------------------------------------------------------
// Timeline
// ---------------------------------------------------------------------------

#[derive(Serialize, Clone, Copy)]
#[serde(rename_all = "lowercase")]
pub enum EventKind {
    /// An open-source tool with Rust inside.
    Tool,
    /// A company decision or statement.
    Company,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Event {
    when: &'static str,
    kind: EventKind,
    who: &'static str,
    title: &'static str,
    body: &'static str,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Timeline {
    note: &'static str,
    events: &'static [Event],
}

const TIMELINE: Timeline = Timeline {
    note: "Years are first public releases. Entries marked Recent are as reported in the source talk.",
    events: &[
        Event {
            when: "2020",
            kind: EventKind::Tool,
            who: "Hugging Face",
            title: "Tokenizers ships with a Rust core",
            body: "The library that splits text into tokens for a model is written in Rust. You use it from Python.",
        },
        Event {
            when: "2020",
            kind: EventKind::Tool,
            who: "Polars",
            title: "Polars arrives",
            body: "A DataFrame library written in Rust. It now beats pandas on big data sets.",
        },
        Event {
            when: "2022",
            kind: EventKind::Tool,
            who: "Astral",
            title: "Ruff makes Python linting feel instant",
            body: "A linter and formatter for Python code, written in Rust.",
        },
        Event {
            when: "2022",
            kind: EventKind::Tool,
            who: "Hugging Face",
            title: "safetensors stores model weights safely",
            body: "A file format for model weights that loads fast and cannot run hidden code when opened. Written in Rust.",
        },
        Event {
            when: "2022",
            kind: EventKind::Tool,
            who: "OpenAI",
            title: "tiktoken goes open source",
            body: "OpenAI's tokenizer. The Python package you install has its core written in Rust.",
        },
        Event {
            when: "2023",
            kind: EventKind::Tool,
            who: "Pydantic",
            title: "Pydantic 2 moves its core to Rust",
            body: "Pydantic validates data all over the AI ecosystem. Its rewritten Rust core made it much faster.",
        },
        Event {
            when: "2023",
            kind: EventKind::Tool,
            who: "Hugging Face",
            title: "Text Generation Inference",
            body: "Hugging Face's server for running large language models in production. Its serving layer relies on Rust.",
        },
        Event {
            when: "2023",
            kind: EventKind::Tool,
            who: "Hugging Face",
            title: "Candle, a machine learning framework in Rust",
            body: "Run models without Python at all, on CPU or GPU.",
        },
        Event {
            when: "2023",
            kind: EventKind::Company,
            who: "Elon Musk",
            title: "A tweet starts a debate",
            body: "Musk predicts Rust will replace Python as the go-to language for building AGI, and sets off a wider conversation about language choice in AI research.",
        },
        Event {
            when: "2024",
            kind: EventKind::Tool,
            who: "Astral",
            title: "uv makes Python packaging fast",
            body: "A Python package and project manager written in Rust. Installs that used to drag now feel instant.",
        },
        Event {
            when: "Recent",
            kind: EventKind::Company,
            who: "xAI",
            title: "xAI's code is mostly Rust",
            body: "Musk adds that the code at his AI company, xAI, is mostly Rust.",
        },
        Event {
            when: "Recent",
            kind: EventKind::Company,
            who: "X",
            title: "X replaces legacy Twitter code",
            body: "X is rapidly replacing legacy Twitter Scala code with Rust.",
        },
        Event {
            when: "Recent",
            kind: EventKind::Company,
            who: "GitHub",
            title: "The Copilot runtime moves to Rust",
            body: "GitHub announces it is migrating the GitHub Copilot runtime from TypeScript on Node.js to Rust.",
        },
    ],
};

pub async fn timeline() -> Json<&'static Timeline> {
    Json(&TIMELINE)
}

// ---------------------------------------------------------------------------
// The two layers of AI work
// ---------------------------------------------------------------------------

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Side {
    name: &'static str,
    languages: &'static str,
    goal: &'static str,
    needs: &'static [&'static str],
    verdict: &'static str,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Layers {
    research: Side,
    systems: Side,
}

const LAYERS: Layers = Layers {
    research: Side {
        name: "Research layer",
        languages: "Python",
        goal: "Try ideas fast",
        needs: &[
            "Change a model in five minutes",
            "Code other people can read without a headache",
            "Libraries for everything: NumPy, pandas, PyTorch, JAX, OpenCV, Transformers, LangChain",
        ],
        verdict: "Python is great at this, and it is not going anywhere.",
    },
    systems: Side {
        name: "Systems layer",
        languages: "C and C++ for decades, now more and more Rust",
        goal: "Run fast, for months",
        needs: &[
            "Raw speed",
            "Tight control over memory",
            "Code that runs for months without falling over",
        ],
        verdict: "Python is bad at this. This is the layer Rust is taking over.",
    },
};

pub async fn layers() -> Json<&'static Layers> {
    Json(&LAYERS)
}

// ---------------------------------------------------------------------------
// Memory safety
// ---------------------------------------------------------------------------

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Meter {
    who: &'static str,
    percent: u8,
    what: &'static str,
    source: &'static str,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Safety {
    meters: &'static [Meter],
    analogy: &'static str,
    cpp: CodeSample,
    cpp_result: &'static str,
    rust: CodeSample,
    rust_result: &'static str,
    compiler_output: &'static str,
    what_happens: &'static [&'static str],
}

const SAFETY: Safety = Safety {
    meters: &[
        Meter {
            who: "Microsoft",
            percent: 70,
            what: "of the security bugs it fixes each year are memory safety bugs",
            source: "Microsoft Security Response Center, 2019",
        },
        Meter {
            who: "Google Chromium",
            percent: 70,
            what: "of its serious security bugs are memory safety bugs",
            source: "The Chromium project, 2020",
        },
    ],
    analogy: "Imagine writing down a friend's address, and then they move house. Your note still points at the old house. Whoever lives there now gets your letters.",
    cpp: CodeSample {
        language: Lang::Cpp,
        filename: "main.cpp",
        caption: "C++: compiles without a single error",
        code: r##"#include <iostream>
#include <vector>

int main() {
    std::vector<int> scores = {90, 85, 77};
    int& first = scores[0]; // remember the first score
    scores.push_back(60);   // may move every score to new memory
    std::cout << first;     // reads the old, freed memory
}"##,
    },
    cpp_result: "It compiles. The bug ships. Maybe it prints the right number, maybe garbage, maybe it crashes, maybe an attacker uses it.",
    rust: CodeSample {
        language: Lang::Rust,
        filename: "main.rs",
        caption: "Rust: the same mistake",
        code: r##"fn main() {
    let mut scores = vec![90, 85, 77];
    let first = &scores[0]; // borrow the first score
    scores.push(60);        // try to grow the vector
    println!("{first}");    // still using the borrow
}"##,
    },
    rust_result: "It does not compile. The bug never leaves your editor.",
    compiler_output: r##"error[E0502]: cannot borrow `scores` as mutable because it is also borrowed as immutable
 --> main.rs:4:5
  |
3 |     let first = &scores[0]; // borrow the first score
  |                  ------ immutable borrow occurs here
4 |     scores.push(60);        // try to grow the vector
  |     ^^^^^^^^^^^^^^^ mutable borrow occurs here
5 |     println!("{first}");    // still using the borrow
  |                ----- immutable borrow later used here"##,
    what_happens: &[
        "first points at the first score in the list.",
        "Adding a score needs more room, so the list may move to a bigger block of memory and free the old one.",
        "first still points at the old spot. Reading it is a use-after-free bug.",
    ],
};

pub async fn safety() -> Json<&'static Safety> {
    Json(&SAFETY)
}

// ---------------------------------------------------------------------------
// The four reasons
// ---------------------------------------------------------------------------

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Reason {
    id: &'static str,
    number: u8,
    title: &'static str,
    summary: &'static str,
    problem: &'static str,
    rust_way: &'static str,
    why_ai: &'static str,
    samples: &'static [CodeSample],
    compiler_output: Option<&'static str>,
    /// What to change so the code in `compiler_output` compiles.
    compiler_note: Option<&'static str>,
}

const REASONS: &[Reason] = &[
    Reason {
        id: "predictable-speed",
        number: 1,
        title: "Predictable speed",
        summary: "No garbage collector, so no surprise pauses.",
        problem: "Python manages memory for you. Every so often its runtime stops to clean up memory nobody is using anymore. In a notebook, nobody cares. In a service answering thousands of requests a second, where the slowest 1% of replies really matter, those little pauses become slow answers for real users.",
        rust_way: "Rust has no garbage collector. Memory is freed at exact, predictable points in your code: the moment the value that owns it goes out of scope.",
        why_ai: "Inference servers, real-time systems and anything a user is waiting on get steady, boring latency. Boring is exactly what you want.",
        samples: &[CodeSample {
            language: Lang::Rust,
            filename: "main.rs",
            caption: "You can point at the exact line where memory is freed",
            code: r##"fn handle_request() {
    let batch = vec![0.0_f32; 1_000_000]; // 4 MB for this request

    run_model(&batch);

} // `batch` is freed right here, every time. No clean-up pause later."##,
        }],
        compiler_output: None,
        compiler_note: None,
    },
    Reason {
        id: "no-gil",
        number: 2,
        title: "Real parallel threads",
        summary: "No global interpreter lock, and the compiler checks thread safety.",
        problem: "For years Python's global interpreter lock, the GIL, meant only one thread could run Python code at a time. Python 3.13 added an optional build without it, but the ecosystem is still catching up.",
        rust_way: "Rust has no such limit. Its type system tracks which data is safe to share between threads, so you can write truly parallel code, and the compiler stops you the moment you get it wrong. People call this fearless concurrency, and the name fits.",
        why_ai: "In training, the bottleneck is often not the GPU but the CPU feeding it. If the data pipeline cannot keep up, expensive GPUs just sit there doing nothing.",
        samples: &[
            CodeSample {
                language: Lang::Rust,
                filename: "pipeline.rs",
                caption: "Spread work across every CPU core by changing one word",
                code: r##"use rayon::prelude::*;

let ready: Vec<Image> = raw_batch
    .par_iter()      // was .iter(): now runs on all cores
    .map(normalize)
    .collect();"##,
            },
            CodeSample {
                language: Lang::Rust,
                filename: "main.rs",
                caption: "Share data the unsafe way and Rust refuses",
                code: r##"use std::rc::Rc;
use std::thread;

fn main() {
    let weights = Rc::new(vec![0.1, 0.2, 0.3]);
    let worker = thread::spawn(move || {
        println!("{weights:?}");
    });
    worker.join().unwrap();
}"##,
            },
        ],
        compiler_output: Some(
            r##"error[E0277]: `Rc<Vec<f64>>` cannot be sent between threads safely
 --> main.rs:6:32
  |
  = help: within `{closure@main.rs:6:32: 6:39}`, the trait `Send` is not implemented for `Rc<Vec<f64>>`"##,
        ),
        compiler_note: Some(
            "Rc is a shared pointer that is not safe to use from two threads, and the compiler knows it. Swap Rc for Arc, its thread-safe sibling, and the program compiles and runs.",
        ),
    },
    Reason {
        id: "memory-layout",
        number: 3,
        title: "Control over memory layout",
        summary: "Decide exactly how numbers sit in memory, then process many at once.",
        problem: "AI work means moving huge arrays of numbers around, and how those numbers sit in memory decides how fast the CPU can read them. A Python list does not hold numbers side by side: it holds pointers to number objects scattered around memory.",
        rust_way: "Rust lets you control layout, alignment and allocation precisely. It also has good access to SIMD, instructions that process many numbers in a single step. You get the same level of control as C++ with far fewer ways to shoot yourself in the foot.",
        why_ai: "Embeddings, tensors and token buffers are long rows of numbers. Packing them tightly and handling 8 at a time instead of 1 is the difference between fast and slow.",
        samples: &[CodeSample {
            language: Lang::Rust,
            filename: "embedding.rs",
            caption: "Choose the layout, and let the compiler use SIMD",
            code: r##"#[repr(C, align(64))] // C layout, 64-byte aligned
struct Embedding {
    values: [f32; 16], // 16 numbers, side by side
}

fn scale(values: &mut [f32], factor: f32) {
    for v in values.iter_mut() {
        *v *= factor; // becomes SIMD instructions
    }
}"##,
        }],
        compiler_output: None,
        compiler_note: None,
    },
    Reason {
        id: "python-interop",
        number: 4,
        title: "It plugs into Python",
        summary: "Write the fast part in Rust, import it from Python.",
        problem: "Rust never asked the AI world to give up Python. Researchers keep their notebooks and scripts. Only the slow, critical part moves.",
        rust_way: "With PyO3 and maturin, you write a library in Rust and import it from Python like any other module.",
        why_ai: "Python users get the speed up, and most of the time they never even know Rust was involved. That is why Rust is spreading so fast.",
        samples: &[
            CodeSample {
                language: Lang::Shell,
                filename: "terminal",
                caption: "Create a project",
                code: r##"pip install maturin
maturin new -b pyo3 fastmath
cd fastmath"##,
            },
            CodeSample {
                language: Lang::Rust,
                filename: "src/lib.rs",
                caption: "Write the fast part in Rust",
                code: r##"use pyo3::prelude::*;

/// Add up the squares of a list of numbers.
#[pyfunction]
fn sum_squares(values: Vec<f64>) -> f64 {
    values.iter().map(|x| x * x).sum()
}

/// The module Python imports. The name must match Cargo.toml.
#[pymodule]
fn fastmath(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(sum_squares, m)?)?;
    Ok(())
}"##,
            },
            CodeSample {
                language: Lang::Shell,
                filename: "terminal",
                caption: "Build it and install it into your virtual environment",
                code: r##"maturin develop --release"##,
            },
            CodeSample {
                language: Lang::Python,
                filename: "demo.py",
                caption: "Import it like any other Python module",
                code: r##"import fastmath

print(fastmath.sum_squares([1.0, 2.0, 3.0]))  # 14.0"##,
            },
        ],
        compiler_output: None,
        compiler_note: None,
    },
];

pub async fn reasons() -> Json<&'static [Reason]> {
    Json(REASONS)
}

// ---------------------------------------------------------------------------
// Toolbox: Rust already inside AI tools
// ---------------------------------------------------------------------------

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Tool {
    name: &'static str,
    maker: &'static str,
    category: &'static str,
    what: &'static str,
    rust_part: &'static str,
    url: &'static str,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Toolbox {
    categories: &'static [&'static str],
    tools: &'static [Tool],
}

const TOOLBOX: Toolbox = Toolbox {
    categories: &[
        "Text and tokens",
        "Model files",
        "Data",
        "Python tooling",
        "Vector search",
        "ML frameworks",
        "Model serving",
    ],
    tools: &[
        Tool {
            name: "Tokenizers",
            maker: "Hugging Face",
            category: "Text and tokens",
            what: "Splits text into the tokens a model reads, fast enough for training-scale data.",
            rust_part: "Core in Rust, used from Python",
            url: "https://github.com/huggingface/tokenizers",
        },
        Tool {
            name: "tiktoken",
            maker: "OpenAI",
            category: "Text and tokens",
            what: "The tokenizer used with OpenAI's models.",
            rust_part: "Core in Rust, used from Python",
            url: "https://github.com/openai/tiktoken",
        },
        Tool {
            name: "safetensors",
            maker: "Hugging Face",
            category: "Model files",
            what: "A file format for model weights that loads fast and cannot run hidden code when opened.",
            rust_part: "Written in Rust, used from Python",
            url: "https://github.com/huggingface/safetensors",
        },
        Tool {
            name: "Pydantic",
            maker: "Pydantic",
            category: "Data",
            what: "Checks that data has the shape you expect. Used all over the AI ecosystem.",
            rust_part: "Core rewritten in Rust, much faster",
            url: "https://github.com/pydantic/pydantic-core",
        },
        Tool {
            name: "Polars",
            maker: "Polars",
            category: "Data",
            what: "DataFrames for cleaning and reshaping data, beating pandas on big data sets.",
            rust_part: "Written in Rust, with a Python API",
            url: "https://github.com/pola-rs/polars",
        },
        Tool {
            name: "Ruff",
            maker: "Astral",
            category: "Python tooling",
            what: "Finds mistakes in Python code and formats it, almost instantly.",
            rust_part: "Written in Rust",
            url: "https://github.com/astral-sh/ruff",
        },
        Tool {
            name: "uv",
            maker: "Astral",
            category: "Python tooling",
            what: "Installs Python packages and manages projects, far faster than the classic tools.",
            rust_part: "Written in Rust",
            url: "https://github.com/astral-sh/uv",
        },
        Tool {
            name: "Qdrant",
            maker: "Qdrant",
            category: "Vector search",
            what: "Stores embeddings and finds the most similar ones: the search behind many AI apps.",
            rust_part: "Written in Rust",
            url: "https://github.com/qdrant/qdrant",
        },
        Tool {
            name: "LanceDB",
            maker: "LanceDB",
            category: "Vector search",
            what: "A database for vectors and other AI data that runs inside your app.",
            rust_part: "Core in Rust",
            url: "https://github.com/lancedb/lancedb",
        },
        Tool {
            name: "Candle",
            maker: "Hugging Face",
            category: "ML frameworks",
            what: "A small machine learning framework for running models, on CPU or GPU.",
            rust_part: "Pure Rust",
            url: "https://github.com/huggingface/candle",
        },
        Tool {
            name: "Burn",
            maker: "Tracel AI",
            category: "ML frameworks",
            what: "A deep learning framework for training and running models.",
            rust_part: "Pure Rust",
            url: "https://github.com/tracel-ai/burn",
        },
        Tool {
            name: "Text Generation Inference",
            maker: "Hugging Face",
            category: "Model serving",
            what: "Serves large language models to users in production.",
            rust_part: "Serving layer in Rust",
            url: "https://github.com/huggingface/text-generation-inference",
        },
    ],
};

pub async fn toolbox() -> Json<&'static Toolbox> {
    Json(&TOOLBOX)
}

// ---------------------------------------------------------------------------
// Glossary
// ---------------------------------------------------------------------------

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Term {
    term: &'static str,
    plain: &'static str,
}

const GLOSSARY: &[Term] = &[
    Term {
        term: "Research layer",
        plain: "The part of AI work where people try ideas quickly: notebooks, training scripts, experiments. Python's home.",
    },
    Term {
        term: "Systems layer",
        plain: "The part that has to be fast, careful with memory and able to run for months: servers, data loaders, tokenizers, file formats.",
    },
    Term {
        term: "Inference",
        plain: "Running a trained model to get answers, as opposed to training it.",
    },
    Term {
        term: "Tokenizer",
        plain: "Software that splits text into tokens, the small pieces a language model reads.",
    },
    Term {
        term: "CUDA kernel",
        plain: "A small program that runs on an NVIDIA GPU, spread across thousands of threads at once.",
    },
    Term {
        term: "Memory safety",
        plain: "A guarantee that a program only reads and writes memory it is allowed to use. Breaking it causes crashes and security holes.",
    },
    Term {
        term: "Use-after-free",
        plain: "Using memory after it has been handed back. The pointer still exists, but what it points at is gone.",
    },
    Term {
        term: "Ownership",
        plain: "Rust's rule that every value has exactly one owner. When the owner goes out of scope, the value is freed.",
    },
    Term {
        term: "Borrow checker",
        plain: "The part of the Rust compiler that checks every reference is used safely. It turns memory bugs into compile errors.",
    },
    Term {
        term: "Garbage collector",
        plain: "A runtime helper that finds unused memory and frees it, sometimes pausing your program to do so. Rust does not have one.",
    },
    Term {
        term: "Tail latency (p99)",
        plain: "How slow the slowest replies are. p99 is the time that 99 out of 100 requests beat.",
    },
    Term {
        term: "GIL",
        plain: "Python's global interpreter lock. It lets only one thread run Python code at a time.",
    },
    Term {
        term: "Data race",
        plain: "Two threads touching the same data at once, at least one of them writing. The result depends on luck. Rust rejects these when compiling.",
    },
    Term {
        term: "Fearless concurrency",
        plain: "Writing multi-threaded code knowing the compiler will catch data races for you.",
    },
    Term {
        term: "SIMD",
        plain: "Single instruction, multiple data: one CPU instruction that works on several numbers at once.",
    },
    Term {
        term: "Bindings",
        plain: "Glue code that lets one language call a library written in another.",
    },
    Term {
        term: "PyO3",
        plain: "A Rust library for building Python modules in Rust, and for calling Python from Rust.",
    },
    Term {
        term: "maturin",
        plain: "A build tool that compiles a PyO3 project and installs it as a normal Python package.",
    },
];

pub async fn glossary() -> Json<&'static [Term]> {
    Json(GLOSSARY)
}
