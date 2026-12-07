//! A short quiz. Questions go to the browser without their answers; the
//! answers are checked here, on the server.

use axum::{Json, http::StatusCode};
use serde::{Deserialize, Serialize};

struct Question {
    prompt: &'static str,
    options: &'static [&'static str],
    answer: usize,
    explanation: &'static str,
}

const QUESTIONS: &[Question] = &[
    Question {
        prompt: "In a PyTorch training script, where does most of the heavy math actually run?",
        options: &[
            "Inside the Python interpreter",
            "In C++ and CUDA code running on the GPU",
            "In the web browser",
            "In a Rust server",
        ],
        answer: 1,
        explanation: "Python is the steering wheel. It hands each job to a C++ library, which launches CUDA kernels on the GPU. That is where the math happens.",
    },
    Question {
        prompt: "Roughly what share of the security bugs Microsoft fixes each year come down to memory safety?",
        options: &["About 10%", "About 30%", "About 70%", "About 95%"],
        answer: 2,
        explanation: "Around 70%. Google's Chromium team reported a similar share. These are experienced engineers writing careful C++, and the bugs still slip through.",
    },
    Question {
        prompt: "Why does Rust give steadier response times than a language with a garbage collector?",
        options: &[
            "It runs everything on the GPU",
            "It caches every response",
            "It frees memory at exact, predictable points instead of pausing to clean up",
            "It skips error checking at runtime",
        ],
        answer: 2,
        explanation: "Rust has no garbage collector. A value is freed the moment its owner goes out of scope, so there are no surprise clean-up pauses.",
    },
    Question {
        prompt: "What did Python's global interpreter lock (GIL) limit for many years?",
        options: &[
            "Only one thread could run Python code at a time",
            "Programs could use at most 4 GB of memory",
            "Only one GPU could be used per machine",
            "Python files could not import Rust code",
        ],
        answer: 0,
        explanation: "With the GIL, threads take turns running Python code. Rust has no such lock, and its compiler checks that shared data is used safely.",
    },
    Question {
        prompt: "What do PyO3 and maturin let you do?",
        options: &[
            "Convert Python code to Rust automatically",
            "Write a library in Rust and import it from Python like any other module",
            "Run Rust code inside a CUDA kernel",
            "Replace Jupyter notebooks",
        ],
        answer: 1,
        explanation: "PyO3 connects Rust and Python, and maturin builds the result into a Python package. Python users get the speed up, often without knowing Rust is involved.",
    },
    Question {
        prompt: "According to the talk, what is Rust really replacing in AI?",
        options: &[
            "Python itself",
            "The GPU",
            "The C++ underneath Python",
            "Jupyter notebooks",
        ],
        answer: 2,
        explanation: "Rust is not replacing Python in AI. It is quietly replacing the C++ underneath it, and becoming the default choice for AI infrastructure.",
    },
];

#[derive(Serialize)]
pub struct PublicQuestion {
    id: usize,
    prompt: &'static str,
    options: &'static [&'static str],
}

pub async fn questions() -> Json<Vec<PublicQuestion>> {
    Json(
        QUESTIONS
            .iter()
            .enumerate()
            .map(|(id, q)| PublicQuestion { id, prompt: q.prompt, options: q.options })
            .collect(),
    )
}

#[derive(Deserialize)]
pub struct Submission {
    /// One entry per question, in order. `null` means "not answered".
    answers: Vec<Option<usize>>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct QuestionResult {
    id: usize,
    correct: bool,
    correct_option: usize,
    explanation: &'static str,
}

#[derive(Serialize)]
pub struct Score {
    score: usize,
    total: usize,
    results: Vec<QuestionResult>,
}

pub async fn check(
    Json(submission): Json<Submission>,
) -> Result<Json<Score>, (StatusCode, Json<serde_json::Value>)> {
    if submission.answers.len() != QUESTIONS.len() {
        return Err((
            StatusCode::UNPROCESSABLE_ENTITY,
            Json(serde_json::json!({
                "error": format!(
                    "Expected {} answers, got {}. Send one entry per question, using null for unanswered ones.",
                    QUESTIONS.len(),
                    submission.answers.len()
                )
            })),
        ));
    }
    Ok(Json(score(&submission.answers)))
}

fn score(answers: &[Option<usize>]) -> Score {
    let results: Vec<QuestionResult> = QUESTIONS
        .iter()
        .zip(answers)
        .enumerate()
        .map(|(id, (q, given))| QuestionResult {
            id,
            correct: *given == Some(q.answer),
            correct_option: q.answer,
            explanation: q.explanation,
        })
        .collect();

    Score {
        score: results.iter().filter(|r| r.correct).count(),
        total: QUESTIONS.len(),
        results,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_answer_points_at_a_real_option() {
        for q in QUESTIONS {
            assert!(q.answer < q.options.len(), "bad answer index for: {}", q.prompt);
        }
    }

    #[test]
    fn scores_correct_and_missing_answers() {
        let mut answers: Vec<Option<usize>> = QUESTIONS.iter().map(|q| Some(q.answer)).collect();
        assert_eq!(score(&answers).score, QUESTIONS.len());

        answers[0] = None;
        answers[1] = Some(0);
        let result = score(&answers);
        assert_eq!(result.score, QUESTIONS.len() - 2);
        assert!(!result.results[0].correct);
        assert!(!result.results[1].correct);
    }
}
