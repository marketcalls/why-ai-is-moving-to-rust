import { useState } from 'react'
import { checkQuiz, useApi, type QuizQuestion, type QuizScore } from '../lib/api'
import { Loadable, Section, buttonPrimary, buttonSecondary } from './ui'

export function Quiz() {
  const state = useApi<QuizQuestion[]>('/api/quiz')
  return (
    <Section
      id="quiz"
      title="Check what you learned"
      intro="Six quick questions. Your answers are checked by the Rust server, so the answers are not hiding in this page's code."
    >
      <Loadable state={state} minHeight="40rem">
        {(questions) => <QuizBody questions={questions} />}
      </Loadable>
    </Section>
  )
}

function QuizBody({ questions }: { questions: QuizQuestion[] }) {
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null))
  const [result, setResult] = useState<QuizScore>()
  const [error, setError] = useState<string>()
  const [checking, setChecking] = useState(false)

  const answered = answers.filter((a) => a !== null).length

  const submit = async () => {
    setChecking(true)
    setError(undefined)
    try {
      setResult(await checkQuiz(answers))
    } catch (err) {
      setError(
        err instanceof TypeError
          ? 'Could not reach the server to check your answers. Check that the Axum server is running, then try again.'
          : `Your answers were not checked: ${err instanceof Error ? err.message : String(err)}`,
      )
    } finally {
      setChecking(false)
    }
  }

  const reset = () => {
    setAnswers(questions.map(() => null))
    setResult(undefined)
    setError(undefined)
    document.getElementById('quiz')?.scrollIntoView()
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
      className="max-w-[60rem]"
    >
      {result && (
        <div role="status" className="mb-10 rounded-2xl bg-ink p-6 text-panel md:p-8">
          <p className="font-casual text-h2 font-extrabold">
            {result.score} of {result.total} right
          </p>
          <p className="mt-2 text-panel/80">
            {result.score === result.total
              ? 'Perfect. You can explain to anyone why AI is moving to Rust.'
              : 'Read the explanations below, then try again whenever you like.'}
          </p>
        </div>
      )}

      <ol className="space-y-10">
        {questions.map((q, qi) => {
          const outcome = result?.results[qi]
          return (
            <li key={q.id}>
              <fieldset disabled={result !== undefined}>
                <legend className="max-w-[46rem] font-bold text-pretty">
                  <span className="text-steel">{qi + 1}. </span>
                  {q.prompt}
                </legend>
                <div className="mt-3 grid gap-2 md:grid-cols-2">
                  {q.options.map((option, oi) => {
                    const chosen = answers[qi] === oi
                    const isAnswer = outcome?.correctOption === oi
                    let tone = chosen ? 'border-ink bg-panel' : 'border-hair bg-panel/60 hover:border-ink/40'
                    if (outcome) {
                      tone = isAnswer
                        ? 'border-ink bg-panel shadow-[inset_0_0_0_1px_var(--color-ink)]'
                        : chosen
                          ? 'border-critical bg-panel'
                          : 'border-hair bg-panel/40 opacity-70'
                    }
                    return (
                      <label
                        key={option}
                        className={`flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 text-base transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${tone}`}
                      >
                        <input
                          type="radio"
                          name={`q-${q.id}`}
                          checked={chosen}
                          onChange={() => setAnswers((a) => a.map((v, i) => (i === qi ? oi : v)))}
                          className="mt-1 size-4 accent-ink focus:outline-none"
                        />
                        <span className="flex-1">{option}</span>
                        {outcome && isAnswer && <span className="text-sm font-bold">Answer</span>}
                        {outcome && chosen && !isAnswer && <span className="text-sm font-bold text-critical">Your pick</span>}
                      </label>
                    )
                  })}
                </div>
              </fieldset>
              {outcome && (
                <p className="mt-3 text-base text-pretty">
                  <strong>{outcome.correct ? 'Correct.' : answers[qi] === null ? 'Not answered.' : 'Not quite.'}</strong>{' '}
                  <span className="text-steel">{outcome.explanation}</span>
                </p>
              )}
            </li>
          )
        })}
      </ol>

      {error && (
        <p role="alert" className="mt-8 rounded-lg border border-critical/40 bg-panel p-4 text-base">
          {error}
        </p>
      )}

      <div className="mt-10 flex flex-wrap items-center gap-4">
        {result ? (
          <button type="button" onClick={reset} className={buttonSecondary}>
            Try again
          </button>
        ) : (
          <>
            <button type="submit" disabled={answered === 0 || checking} className={buttonPrimary}>
              {checking ? 'Checking' : 'Check my answers'}
            </button>
            <span className="text-sm text-steel">
              {answered} of {questions.length} answered
            </span>
          </>
        )}
      </div>
    </form>
  )
}
