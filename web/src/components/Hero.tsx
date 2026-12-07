import { useEffect, useState } from 'react'
import { useApi, type Trace } from '../lib/api'
import { LAYER, prefersReducedMotion } from '../lib/layers'
import { Loadable, Swatch, buttonPrimary, buttonSecondary } from './ui'

const STEP_MS = 1300

export function Hero() {
  const traces = useApi<Trace[]>('/api/traces')

  return (
    <section
      id="top"
      aria-labelledby="top-title"
      className="mx-auto grid max-w-6xl gap-12 px-5 pt-12 pb-20 md:px-8 md:pt-20 md:pb-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16"
    >
      <div className="lg:pt-4">
        <h1
          id="top-title"
          className="font-casual text-h1 font-black tracking-[-0.025em] text-balance md:text-display"
        >
          Python steers AI. Rust is rebuilding the engine.
        </h1>
        <p className="mt-7 max-w-[34rem] text-lead text-steel text-pretty">
          A plain-English guide for Rust beginners. Follow one line of AI code down to the hardware, see
          where Rust fits, and learn why OpenAI, Hugging Face, GitHub and xAI are building more of their AI
          infrastructure in Rust.
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <a href="#reasons" className={buttonPrimary}>
            Read the four reasons
          </a>
          <a href="#quiz" className={buttonSecondary}>
            Test yourself
          </a>
        </div>
        <p className="mt-9 max-w-[34rem] text-base text-steel">
          No Rust experience needed. Every term is explained in the{' '}
          <a href="#glossary" className="font-semibold text-ink underline">
            glossary
          </a>
          .
        </p>

        <div className="mt-10 max-w-[34rem] border-t border-hair pt-5">
          <p className="text-sm text-steel">Each layer of the stack keeps one color across the whole page:</p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
            {(['python', 'cpp', 'rust', 'cuda'] as const).map((layer) => (
              <li key={layer} className="inline-flex items-center gap-2">
                <Swatch className={LAYER[layer].swatch} />
                {LAYER[layer].name}
              </li>
            ))}
            <li className="inline-flex items-center gap-2">
              <Swatch className="bg-hw" />
              Hardware
            </li>
          </ul>
        </div>
      </div>

      <Loadable state={traces} minHeight="36rem">
        {(data) => <TraceExplorer traces={data} />}
      </Loadable>
    </section>
  )
}

function TraceExplorer({ traces }: { traces: Trace[] }) {
  const [traceIndex, setTraceIndex] = useState(0)
  const [active, setActive] = useState(-1)
  const [playing, setPlaying] = useState(false)

  const trace = traces[traceIndex]
  const steps = trace.steps
  const last = steps.length - 1

  // The page's one unprompted motion: run the first example once on load.
  useEffect(() => {
    if (prefersReducedMotion()) {
      setActive(0)
      return
    }
    const timer = window.setTimeout(() => setPlaying(true), 700)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!playing) return
    if (active >= last) {
      setPlaying(false)
      return
    }
    const timer = window.setTimeout(() => setActive((a) => a + 1), active < 0 ? 120 : STEP_MS)
    return () => window.clearTimeout(timer)
  }, [playing, active, last])

  const run = () => {
    setActive(-1)
    setPlaying(true)
  }

  const chooseTrace = (index: number) => {
    setTraceIndex(index)
    setActive(-1)
    setPlaying(true)
  }

  const chooseStep = (index: number) => {
    setPlaying(false)
    setActive(index)
  }

  const current = active >= 0 ? steps[active] : undefined

  return (
    <div className="rounded-2xl border border-hair bg-panel p-5 shadow-[0_24px_48px_-32px_rgba(23,34,49,0.35)] md:p-7">
      <p className="font-semibold">Follow one line of code to the hardware</p>

      <div role="group" aria-label="Choose an example" className="mt-3 flex flex-wrap gap-2">
        {traces.map((t, i) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={i === traceIndex}
            onClick={() => chooseTrace(i)}
            className={`rounded-full px-3.5 py-1.5 font-code text-sm transition-colors ${
              i === traceIndex ? 'bg-ink text-panel' : 'bg-wash text-ink hover:bg-hair'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-base text-steel">{trace.summary}</p>

      <ol className="mt-6 space-y-3" aria-label={`Layers for ${trace.label}`}>
        {steps.map((step, i) => {
          const meta = LAYER[step.layer]
          const lit = active >= i
          const isCurrent = active === i
          return (
            <li key={`${trace.id}-${i}`} className="relative pl-9">
              {i < last && (
                <span aria-hidden="true" className="absolute top-1/2 left-[11px] h-[calc(100%+0.75rem)] w-0.5 bg-hair">
                  <span
                    className="block size-full origin-top bg-ink transition-transform duration-700 ease-out"
                    style={{ transform: `scaleY(${active > i ? 1 : 0})` }}
                  />
                </span>
              )}
              <span
                aria-hidden="true"
                className={`absolute top-1/2 left-1.5 size-3.5 -translate-y-1/2 rounded-full ring-[3px] ring-panel transition-colors duration-300 ${
                  lit ? meta.swatch : 'bg-hair'
                }`}
              />
              <button
                type="button"
                onClick={() => chooseStep(i)}
                aria-current={isCurrent ? 'step' : undefined}
                className={`grid w-full grid-cols-[6px_minmax(0,1fr)] overflow-hidden rounded-lg text-left transition-[background-color,box-shadow] duration-300 ${
                  isCurrent ? 'bg-paper shadow-[inset_0_0_0_2px_var(--color-ink)]' : 'bg-paper/50 hover:bg-paper'
                }`}
              >
                <span aria-hidden="true" className={`${meta.swatch} transition-opacity duration-300 ${lit ? '' : 'opacity-30'}`} />
                <span className="px-4 py-3">
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-sm font-bold">{meta.name}</span>
                    <span className="text-sm text-steel">{step.title}</span>
                  </span>
                  {step.code ? (
                    <code className="mt-1 block truncate font-code text-[0.9375rem]">{step.code}</code>
                  ) : (
                    <span className="mt-1 block text-[0.9375rem] text-steel">Hardware: the work runs here</span>
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ol>

      <div className="mt-6 border-t border-hair pt-5">
        <div aria-live="polite" className="min-h-[7.5rem]">
          {current ? (
            <>
              <p className="text-sm text-steel">
                Step {active + 1} of {steps.length}
              </p>
              <p className="mt-1 text-pretty">{current.text}</p>
            </>
          ) : (
            <p className="text-steel">Press Run this line to follow it down the stack, or pick any layer.</p>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={run} disabled={playing} className={buttonPrimary}>
            {playing ? 'Running' : active >= last ? 'Run it again' : 'Run this line'}
          </button>
          <button
            type="button"
            onClick={() => chooseStep(Math.min(active + 1, last))}
            disabled={active >= last}
            className={buttonSecondary}
          >
            Next layer
          </button>
        </div>
      </div>
    </div>
  )
}
