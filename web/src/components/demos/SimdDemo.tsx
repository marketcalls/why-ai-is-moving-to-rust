import { useState } from 'react'
import { buttonSmall } from '../ui'

const LIST = [0.5, 1.2, 3.1, 0.7, 2.4, 1.9, 0.3, 4.2]

// Where each Python float object happens to live. Three loose rows, shuffled,
// so the pointers cross the way real heap objects do.
const HEAP: { x: number; y: number }[] = [
  { x: 68, y: 46 },
  { x: 14, y: 4 },
  { x: 82, y: 88 },
  { x: 32, y: 46 },
  { x: 88, y: 4 },
  { x: 8, y: 88 },
  { x: 50, y: 4 },
  { x: 44, y: 88 },
]
const HEAP_H = 118

const NUMBERS = Array.from({ length: 16 }, (_, i) => (i + 1) * 0.5)

export function SimdDemo() {
  return (
    <div className="space-y-6">
      <MemoryPicture />
      <SimdStepper />
    </div>
  )
}

function MemoryPicture() {
  return (
    <figure className="rounded-2xl border border-hair bg-panel p-5 md:p-7">
      <div className="grid gap-10 md:grid-cols-2 md:gap-8">
        <div>
          <p className="text-base font-semibold">A Python list of 8 floats</p>
          <p className="text-sm text-steel">8 pointers, each to a number object stored somewhere else</p>
          <div aria-hidden="true" className="mt-4">
            <div className="grid grid-cols-8 gap-0.5">
              {LIST.map((_, i) => (
                <span key={i} className="grid h-8 place-items-center rounded-[3px] bg-wash font-code text-[0.6875rem] text-steel">
                  ptr
                </span>
              ))}
            </div>
            <div className="relative" style={{ height: HEAP_H + 30 }}>
              <svg
                className="absolute inset-0 size-full"
                viewBox={`0 0 100 ${HEAP_H + 30}`}
                preserveAspectRatio="none"
              >
                {HEAP.map((pos, i) => (
                  <line
                    key={i}
                    x1={((i + 0.5) / 8) * 100}
                    y1={0}
                    x2={pos.x}
                    y2={pos.y + 6}
                    stroke="var(--color-hw)"
                    strokeWidth={1}
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
              </svg>
              {HEAP.map((pos, i) => (
                <span
                  key={i}
                  className="absolute grid h-[1.875rem] w-10 -translate-x-1/2 place-items-center rounded-[3px] bg-python font-code text-xs text-white"
                  style={{ left: `${pos.x}%`, top: pos.y + 6 }}
                >
                  {LIST[i]}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div>
          <p className="text-base font-semibold">
            A Rust <code className="font-code">Vec&lt;f32&gt;</code> of 8 floats
          </p>
          <p className="text-sm text-steel">8 numbers side by side in one block, ready to stream into the CPU</p>
          <div aria-hidden="true" className="mt-4 grid grid-cols-8 gap-0.5">
            {LIST.map((n, i) => (
              <span key={i} className="grid h-8 place-items-center rounded-[3px] bg-rust font-code text-xs text-white">
                {n}
              </span>
            ))}
          </div>
        </div>
      </div>
      <figcaption className="mt-6 border-t border-hair pt-5 text-sm text-steel">
        A simplified picture of memory. Chasing pointers to scattered objects is slow; reading one packed block is
        fast. This is why NumPy, PyTorch and Polars store numbers in packed blocks under the hood.
      </figcaption>
    </figure>
  )
}

function SimdStepper() {
  const [simd, setSimd] = useState(false)
  const [done, setDone] = useState(0)

  const width = simd ? 8 : 1
  const instructions = Math.ceil(done / width)
  const finished = done >= NUMBERS.length

  const chooseMode = (useSimd: boolean) => {
    setSimd(useSimd)
    setDone(0)
  }

  return (
    <figure className="rounded-2xl border border-hair bg-panel p-5 md:p-7">
      <p className="text-base font-semibold">Double 16 numbers</p>
      <div role="group" aria-label="How the CPU works" className="mt-3 flex flex-wrap gap-2">
        {[
          { label: 'One number per instruction', value: false },
          { label: 'SIMD: 8 numbers per instruction', value: true },
        ].map((option) => (
          <button
            key={option.label}
            type="button"
            aria-pressed={simd === option.value}
            onClick={() => chooseMode(option.value)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${
              simd === option.value ? 'bg-ink text-panel' : 'bg-wash text-ink hover:bg-hair'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div aria-hidden="true" className="mt-5 grid grid-cols-8 gap-0.5">
        {NUMBERS.map((n, i) => {
          const processed = i < done
          const inLastBatch = processed && i >= done - width
          return (
            <span
              key={i}
              className={`grid h-11 place-items-center rounded-[3px] font-code text-sm transition-colors duration-200 ${
                processed ? 'bg-rust text-white' : 'bg-paper text-ink'
              } ${inLastBatch ? 'shadow-[inset_0_0_0_2px_var(--color-ink)]' : ''}`}
            >
              {processed ? n * 2 : n}
            </span>
          )
        })}
      </div>

      <p className="mt-4 text-base" aria-live="polite">
        {finished ? (
          <>
            Done: 16 numbers in <strong>{instructions} instructions</strong>
            {simd ? ', 8 times fewer than one at a time.' : '. Try SIMD to see the difference.'}
          </>
        ) : (
          <>
            Instructions used: <strong className="tabular-nums">{instructions}</strong>. Numbers doubled:{' '}
            <span className="tabular-nums">{done}</span> of 16.
          </>
        )}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className={buttonSmall}
          disabled={finished}
          onClick={() => setDone((d) => Math.min(NUMBERS.length, d + width))}
        >
          Run one instruction
        </button>
        <button type="button" className={buttonSmall} disabled={done === 0} onClick={() => setDone(0)}>
          Reset
        </button>
      </div>
    </figure>
  )
}
