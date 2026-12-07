import { useRef, useState, type KeyboardEvent } from 'react'
import type { CodeSample } from '../../lib/api'
import { CodeBlock } from '../Code'
import { Swatch } from '../ui'

const NODES = [
  { swatch: 'bg-rust', code: 'src/lib.rs', text: 'Your fast code, written in Rust' },
  { swatch: 'bg-hw', code: 'maturin develop', text: 'Compiles it into a Python package' },
  { swatch: 'bg-python', code: 'import fastmath', text: 'Python uses it like any module' },
]

export function InteropFlow({ samples }: { samples: CodeSample[] }) {
  const [active, setActive] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const next = (active + (e.key === 'ArrowRight' ? 1 : samples.length - 1)) % samples.length
    setActive(next)
    tabs.current[next]?.focus()
  }

  return (
    <div className="space-y-6">
      <figure className="rounded-2xl border border-hair bg-panel p-5 md:p-7">
        <div className="flex flex-col items-stretch md:flex-row md:items-center">
          {NODES.map((node, i) => (
            <div key={node.code} className="contents">
              <div className="rounded-lg bg-paper px-4 py-3 md:w-[30%] md:shrink-0">
                <p className="flex items-center gap-2 font-code text-sm font-semibold">
                  <Swatch className={node.swatch} />
                  {node.code}
                </p>
                <p className="mt-1 text-sm text-steel">{node.text}</p>
              </div>
              {i < NODES.length - 1 && (
                <div aria-hidden="true" className="flex flex-col items-center py-1 md:flex-1 md:flex-row md:px-1 md:py-0">
                  <span className="h-5 w-0.5 bg-ink md:h-0.5 md:w-full" />
                  <span className="size-0 rotate-90 border-y-[5px] border-l-[8px] border-y-transparent border-l-ink md:rotate-0" />
                </div>
              )}
            </div>
          ))}
        </div>
        <figcaption className="mt-5 text-sm text-steel">
          PyO3 is the Rust library that speaks Python. maturin is the build tool that packages the result.
        </figcaption>
      </figure>

      <div>
        <div role="tablist" aria-label="Steps to call Rust from Python" className="flex flex-wrap gap-2" onKeyDown={onKey}>
          {samples.map((sample, i) => (
            <button
              key={sample.caption}
              ref={(el) => {
                tabs.current[i] = el
              }}
              type="button"
              role="tab"
              id={`interop-tab-${i}`}
              aria-selected={i === active}
              aria-controls="interop-panel"
              tabIndex={i === active ? 0 : -1}
              onClick={() => setActive(i)}
              className={`inline-flex items-center gap-2 rounded-full py-1.5 pr-3.5 pl-1.5 text-sm font-semibold transition-colors ${
                i === active ? 'bg-ink text-panel' : 'bg-wash text-ink hover:bg-hair'
              }`}
            >
              <span
                className={`grid size-6 place-items-center rounded-full text-xs ${
                  i === active ? 'bg-panel text-ink' : 'bg-panel/80'
                }`}
              >
                {i + 1}
              </span>
              {['Create', 'Write Rust', 'Build', 'Import'][i] ?? `Step ${i + 1}`}
            </button>
          ))}
        </div>
        <div id="interop-panel" role="tabpanel" aria-labelledby={`interop-tab-${active}`} className="mt-4">
          <p className="mb-2 text-base font-semibold">
            Step {active + 1} of {samples.length}: {samples[active].caption}
          </p>
          <CodeBlock sample={samples[active]} showCaption={false} />
        </div>
      </div>
    </div>
  )
}
