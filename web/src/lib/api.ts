import { useCallback, useEffect, useState } from 'react'

// Types mirror the JSON served by the Axum server (server/src/*.rs).

export type Layer = 'python' | 'cpp' | 'rust' | 'cuda' | 'gpu' | 'cpu'
export type Lang = 'rust' | 'python' | 'cpp' | 'shell'

export interface CodeSample {
  language: Lang
  filename: string
  caption: string
  code: string
}

export interface Step {
  layer: Layer
  title: string
  code: string | null
  text: string
}

export interface Trace {
  id: string
  label: string
  summary: string
  steps: Step[]
}

export interface TimelineEvent {
  when: string
  kind: 'tool' | 'company'
  who: string
  title: string
  body: string
}

export interface Timeline {
  note: string
  events: TimelineEvent[]
}

export interface Side {
  name: string
  languages: string
  goal: string
  needs: string[]
  verdict: string
}

export interface Layers {
  research: Side
  systems: Side
}

export interface Meter {
  who: string
  percent: number
  what: string
  source: string
}

export interface Safety {
  meters: Meter[]
  analogy: string
  cpp: CodeSample
  cppResult: string
  rust: CodeSample
  rustResult: string
  compilerOutput: string
  whatHappens: string[]
}

export interface Reason {
  id: string
  number: number
  title: string
  summary: string
  problem: string
  rustWay: string
  whyAi: string
  samples: CodeSample[]
  compilerOutput: string | null
  compilerNote: string | null
}

export interface Tool {
  name: string
  maker: string
  category: string
  what: string
  rustPart: string
  url: string
}

export interface Toolbox {
  categories: string[]
  tools: Tool[]
}

export interface Term {
  term: string
  plain: string
}

export interface QuizQuestion {
  id: number
  prompt: string
  options: string[]
}

export interface QuizResult {
  id: number
  correct: boolean
  correctOption: number
  explanation: string
}

export interface QuizScore {
  score: number
  total: number
  results: QuizResult[]
}

export interface ServerStats {
  uptimeSeconds: number
  requestsServed: number
  sampleSize: number
  p50Micros: number
  p99Micros: number
  maxMicros: number
  recentMicros: number[]
}

export interface ApiState<T> {
  data: T | undefined
  error: string | undefined
  retry: () => void
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(path, { signal, headers: { Accept: 'application/json' } })
  if (!response.ok) {
    throw new Error(`The server answered ${response.status} for ${path}.`)
  }
  return (await response.json()) as T
}

/** Load one API resource. Keeps the last good data while retrying. */
export function useApi<T>(path: string): ApiState<T> {
  const [data, setData] = useState<T>()
  const [error, setError] = useState<string>()
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setError(undefined)
    getJson<T>(path, controller.signal)
      .then(setData)
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        setError(
          err instanceof TypeError
            ? `Could not reach the server for ${path}. Check that the Axum server is running on port 3000.`
            : String(err instanceof Error ? err.message : err),
        )
      })
    return () => controller.abort()
  }, [path, attempt])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  return { data, error, retry }
}

/** Poll the live server statistics while the page is visible. */
export function useLiveStats(intervalMs = 3000): ServerStats | undefined {
  const [stats, setStats] = useState<ServerStats>()

  useEffect(() => {
    let timer: number | undefined
    let cancelled = false

    const tick = async () => {
      if (document.visibilityState === 'visible') {
        try {
          const next = await getJson<ServerStats>('/api/stats')
          if (!cancelled) setStats(next)
        } catch {
          // Keep showing the last numbers; the next tick tries again.
        }
      }
      if (!cancelled) timer = window.setTimeout(tick, intervalMs)
    }

    tick()
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [intervalMs])

  return stats
}

export async function checkQuiz(answers: (number | null)[]): Promise<QuizScore> {
  const response = await fetch('/api/quiz/check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ answers }),
  })
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null
    throw new Error(body?.error ?? `The server answered ${response.status}.`)
  }
  return (await response.json()) as QuizScore
}
