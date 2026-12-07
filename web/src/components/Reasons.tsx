import type { ReactNode } from 'react'
import { useApi, type Reason } from '../lib/api'
import { CodeBlock, Terminal } from './Code'
import { InteropFlow } from './demos/InteropFlow'
import { LatencyDemo } from './demos/LatencyDemo'
import { SimdDemo } from './demos/SimdDemo'
import { ThreadLanes } from './demos/ThreadLanes'
import { Loadable, Section } from './ui'

const DEMOS: Record<string, (reason: Reason) => ReactNode> = {
  'predictable-speed': () => <LatencyDemo />,
  'no-gil': () => <ThreadLanes />,
  'memory-layout': () => <SimdDemo />,
  'python-interop': (reason) => <InteropFlow samples={reason.samples} />,
}

export function Reasons() {
  const state = useApi<Reason[]>('/api/reasons')
  return (
    <Section
      id="reasons"
      title="Four reasons Rust fits the engine room"
      intro="The systems layer is where Rust really starts to make sense. Each reason below comes with a small demo you can play with."
    >
      <Loadable state={state} minHeight="80rem">
        {(reasons) => (
          <>
            <nav aria-label="The four reasons">
              <ol className="grid gap-px overflow-hidden rounded-xl border border-hair bg-hair sm:grid-cols-2 lg:grid-cols-4">
                {reasons.map((r) => (
                  <li key={r.id} className="bg-paper">
                    <a href={`#${r.id}`} className="block h-full px-5 py-4 transition-colors hover:bg-panel">
                      <span className="text-sm text-steel">Reason {r.number}</span>
                      <span className="mt-0.5 block font-bold">{r.title}</span>
                      <span className="mt-1 block text-sm text-steel">{r.summary}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
            <div className="mt-16">
              {reasons.map((r) => (
                <ReasonBlock key={r.id} reason={r} total={reasons.length} />
              ))}
            </div>
          </>
        )}
      </Loadable>
    </Section>
  )
}

function ReasonBlock({ reason, total }: { reason: Reason; total: number }) {
  const demo = DEMOS[reason.id]?.(reason)
  const isInterop = reason.id === 'python-interop'

  return (
    <article
      id={reason.id}
      aria-labelledby={`${reason.id}-title`}
      className="grid gap-10 border-t border-hair py-16 first:border-t-0 first:pt-0 last:pb-0 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14"
    >
      <div className="lg:sticky lg:top-24 lg:self-start">
        <p className="text-sm font-semibold text-steel">
          Reason {reason.number} of {total}
        </p>
        <h3 id={`${reason.id}-title`} className="mt-2 font-casual text-h2 font-extrabold tracking-[-0.01em] text-balance">
          {reason.title}
        </h3>
        <p className="mt-3 text-lead text-pretty">{reason.summary}</p>
        <div className="mt-6 space-y-4 text-steel">
          <p className="text-pretty">
            <strong className="text-ink">The problem.</strong> {reason.problem}
          </p>
          <p className="text-pretty">
            <strong className="text-ink">The Rust way.</strong> {reason.rustWay}
          </p>
          <p className="text-pretty">
            <strong className="text-ink">Why AI cares.</strong> {reason.whyAi}
          </p>
        </div>
      </div>

      <div className="min-w-0 space-y-8">
        {demo}
        {!isInterop && reason.samples.map((sample) => <CodeBlock key={sample.caption} sample={sample} />)}
        {reason.compilerOutput && (
          <div>
            <Terminal output={reason.compilerOutput} label="cargo build" />
            {reason.compilerNote && <p className="mt-3 text-base text-steel text-pretty">{reason.compilerNote}</p>}
          </div>
        )}
      </div>
    </article>
  )
}
