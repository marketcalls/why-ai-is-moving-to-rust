import { useMemo, useState, type KeyboardEvent } from 'react'
import { useWidth } from '../../lib/useWidth'
import { Swatch, buttonSmall } from '../ui'

const N = 100
const Y_MAX = 50
const PLOT_H = 132
const TOP = 18
const AXIS_H = 24
const LEFT = 44

interface Sample {
  ms: number
  pause: boolean
}

/** Small seeded random number generator, so a seed always draws the same chart. */
function mulberry32(seed: number) {
  let s = seed
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function simulate(seed: number): { gc: Sample[]; rust: Sample[] } {
  const rand = mulberry32(seed)
  const gc: Sample[] = []
  let nextPause = 6 + Math.floor(rand() * 10)
  for (let i = 0; i < N; i++) {
    let ms = 3 + rand() * 2.2
    let pause = false
    if (i === nextPause) {
      ms += 16 + rand() * 26
      pause = true
      nextPause = i + 10 + Math.floor(rand() * 14)
    }
    gc.push({ ms, pause })
  }
  const rust = Array.from({ length: N }, () => ({ ms: 3.1 + rand() * 1.6, pause: false }))
  return { gc, rust }
}

function percentile(samples: Sample[], p: number): number {
  const sorted = samples.map((s) => s.ms).sort((a, b) => a - b)
  const rank = Math.ceil(p * sorted.length)
  return sorted[Math.min(Math.max(rank, 1), sorted.length) - 1]
}

const fmt = (ms: number) => `${ms.toFixed(1)} ms`

export function LatencyDemo() {
  const [seed, setSeed] = useState(7)
  const data = useMemo(() => simulate(seed), [seed])

  return (
    <figure className="rounded-2xl border border-hair bg-panel p-5 md:p-7">
      <div className="space-y-8">
        <LatencyPanel
          title="A runtime with a garbage collector, like Python"
          swatch="bg-python"
          fill="fill-python"
          samples={data.gc}
          labelPeak
        />
        <LatencyPanel title="Rust, with no garbage collector" swatch="bg-rust" fill="fill-rust" samples={data.rust} />
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-hair pt-5">
        <figcaption className="max-w-[30rem] text-sm text-steel">
          Simulated requests, for illustration only, not a benchmark. Both charts use the same scale. Hover or use
          the arrow keys on a chart to read single requests.
        </figcaption>
        <button type="button" className={buttonSmall} onClick={() => setSeed((s) => s + 1)}>
          Send 100 new requests
        </button>
      </div>
    </figure>
  )
}

function LatencyPanel({
  title,
  swatch,
  fill,
  samples,
  labelPeak = false,
}: {
  title: string
  swatch: string
  fill: string
  samples: Sample[]
  labelPeak?: boolean
}) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)

  const plotW = Math.max(width - LEFT, 100)
  const step = plotW / N
  const barW = Math.max(1, Math.min(24, step - 2))
  const base = TOP + PLOT_H
  const y = (ms: number) => base - (ms / Y_MAX) * PLOT_H
  const centerX = (i: number) => LEFT + i * step + step / 2

  const p50 = percentile(samples, 0.5)
  const p99 = percentile(samples, 0.99)
  const peak = samples.reduce((best, s, i) => (s.ms > samples[best].ms ? i : best), 0)

  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      const delta = e.key === 'ArrowRight' ? 1 : -1
      setHover((h) => Math.min(N - 1, Math.max(0, (h ?? -delta) + delta)))
    } else if (e.key === 'Escape') {
      setHover(null)
    }
  }

  const hovered = hover !== null ? samples[hover] : null
  const tipLeft = hover !== null ? Math.min(Math.max(centerX(hover), 70), width - 70) : 0

  return (
    <div>
      <p className="flex items-center gap-2 text-base font-semibold">
        <Swatch className={swatch} />
        {title}
      </p>
      <div ref={ref} className="relative mt-3">
        <svg
          viewBox={`0 0 ${width} ${TOP + PLOT_H + AXIS_H}`}
          tabIndex={0}
          role="img"
          aria-label={`${title}: 100 simulated requests. Typical reply ${fmt(p50)}, slowest 1 in 100 ${fmt(p99)}.`}
          onKeyDown={onKey}
          onBlur={() => setHover(null)}
          onMouseLeave={() => setHover(null)}
          className="block h-auto w-full overflow-visible"
        >
          {[0, 25, 50].map((v) => (
            <g key={v}>
              <line x1={LEFT} x2={width} y1={y(v)} y2={y(v)} stroke="var(--color-hair)" strokeWidth={1} />
              <text
                x={LEFT - 8}
                y={y(v)}
                dy="0.32em"
                textAnchor="end"
                fontSize={12}
                fill="var(--color-steel)"
                className="tabular-nums"
              >
                {v === 50 ? '50 ms' : v}
              </text>
            </g>
          ))}

          {hover !== null && (
            <rect x={LEFT + hover * step} y={TOP} width={step} height={PLOT_H} fill="var(--color-wash)" />
          )}

          {samples.map((s, i) => {
            const x0 = LEFT + i * step + (step - barW) / 2
            const h = Math.max(1, base - y(s.ms))
            const r = Math.min(4, barW / 2, h)
            const top = base - h
            return (
              <path
                key={i}
                className={fill}
                d={`M${x0},${base} V${top + r} Q${x0},${top} ${x0 + r},${top} H${x0 + barW - r} Q${x0 + barW},${top} ${
                  x0 + barW
                },${top + r} V${base} Z`}
              />
            )
          })}

          {labelPeak && hover === null && samples[peak].pause && (
            <text
              x={Math.min(Math.max(centerX(peak), LEFT + 50), width - 50)}
              y={y(samples[peak].ms) - 7}
              textAnchor="middle"
              fontSize={12}
              fill="var(--color-ink)"
            >
              clean-up pause
            </text>
          )}

          <text x={LEFT} y={base + 17} fontSize={12} fill="var(--color-steel)">
            Request 1
          </text>
          <text x={width} y={base + 17} fontSize={12} textAnchor="end" fill="var(--color-steel)">
            100
          </text>

          {samples.map((_, i) => (
            <rect
              key={i}
              x={LEFT + i * step}
              y={TOP}
              width={step}
              height={PLOT_H}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
            />
          ))}
        </svg>

        {hovered && hover !== null && (
          <div
            role="status"
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-md bg-ink px-2.5 py-1.5 text-sm whitespace-nowrap text-panel"
            style={{ left: tipLeft, top: Math.max(y(hovered.ms) - 8, 4) }}
          >
            Request {hover + 1}: <strong>{fmt(hovered.ms)}</strong>
            {hovered.pause && <span className="block text-panel/75">clean-up pause</span>}
          </div>
        )}
      </div>
      <p className="mt-1 text-sm text-steel">
        Typical reply (p50) <strong className="text-ink tabular-nums">{fmt(p50)}</strong>. Slowest 1 in 100 (p99){' '}
        <strong className="text-ink tabular-nums">{fmt(p99)}</strong>.
      </p>
    </div>
  )
}
