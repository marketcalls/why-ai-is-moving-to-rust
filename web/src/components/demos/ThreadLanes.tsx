import { useEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '../../lib/layers'
import { Swatch, buttonSmall } from '../ui'

const UNITS = 4
const SLICE = 0.25
const LANES = 4
const MS_PER_UNIT = 1100

interface Segment {
  start: number
  end: number
}

// With the GIL, threads take turns: one short time slice each, round robin.
const GIL_SEGMENTS: Segment[][] = Array.from({ length: LANES }, (_, lane) =>
  Array.from({ length: UNITS / SLICE / LANES }, (_, k) => {
    const start = (k * LANES + lane) * SLICE
    return { start, end: start + SLICE }
  }),
)

// In Rust, every thread runs at the same time on its own core.
const RUST_SEGMENTS: Segment[][] = Array.from({ length: LANES }, () => [{ start: 0, end: 1 }])

const pct = (units: number) => `${(units / UNITS) * 100}%`

export function ThreadLanes() {
  // Start on the finished picture; Run replays it.
  const [t, setT] = useState(UNITS)
  const [running, setRunning] = useState(false)
  const frame = useRef<number>(0)

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const run = () => {
    cancelAnimationFrame(frame.current)
    if (prefersReducedMotion()) {
      setT(UNITS)
      return
    }
    setRunning(true)
    const startedAt = performance.now()
    const tick = (now: number) => {
      const next = Math.min(UNITS, (now - startedAt) / MS_PER_UNIT)
      setT(next)
      if (next < UNITS) {
        frame.current = requestAnimationFrame(tick)
      } else {
        setRunning(false)
      }
    }
    frame.current = requestAnimationFrame(tick)
  }

  return (
    <figure className="rounded-2xl border border-hair bg-panel p-5 md:p-7">
      <div className="space-y-9">
        <LanePanel
          title="Python threads, taking turns on the GIL"
          swatch="bg-python"
          segments={GIL_SEGMENTS}
          t={t}
          running={running}
          showLock
          finish={UNITS}
        />
        <LanePanel
          title="Rust threads, all running at once"
          swatch="bg-rust"
          segments={RUST_SEGMENTS}
          t={t}
          running={running}
          finish={1}
        />
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-hair pt-5">
        <figcaption className="max-w-[30rem] text-sm text-steel">
          Illustration: the same CPU-heavy job, such as decoding images for a training batch, split over 4 threads
          on a 4-core CPU. Time is in units.
        </figcaption>
        <button type="button" className={buttonSmall} onClick={run} disabled={running}>
          {running ? 'Running' : 'Run the 4 jobs again'}
        </button>
      </div>
    </figure>
  )
}

function LanePanel({
  title,
  swatch,
  segments,
  t,
  running,
  finish,
  showLock = false,
}: {
  title: string
  swatch: string
  segments: Segment[][]
  t: number
  running: boolean
  finish: number
  showLock?: boolean
}) {
  const lockHolder = running && t < UNITS ? Math.floor(t / SLICE) % LANES : -1
  const done = t >= finish

  return (
    <div>
      <p className="flex items-center gap-2 text-base font-semibold">
        <Swatch className={swatch} />
        {title}
      </p>

      <div className="mt-4 space-y-2">
        {segments.map((lane, i) => (
          <div key={i} className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-3">
            <span className="text-sm text-steel">
              Thread {i + 1}
              {showLock && lockHolder === i && <span className="block text-xs font-semibold text-ink">has the lock</span>}
            </span>
            <div className="relative h-5 rounded bg-wash/70">
              {lane
                .filter((s) => s.start < t)
                .map((s) => (
                  <span
                    key={s.start}
                    className={`absolute inset-y-0 rounded-[3px] ${swatch}`}
                    style={{ left: pct(s.start), width: `calc(${pct(Math.min(s.end, t) - s.start)} - 2px)` }}
                  />
                ))}
              {running && <span className="absolute -inset-y-1 w-px bg-ink" style={{ left: pct(t) }} />}
            </div>
          </div>
        ))}

        <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-3 pt-2">
          <span className="text-sm font-semibold">GPU</span>
          <div className="relative h-5 rounded bg-wash/70">
            <span
              className="absolute inset-y-0 left-0 rounded-[3px] bg-hw/35"
              style={{ width: `calc(${pct(Math.min(t, finish))} - 2px)` }}
            />
            {t > finish && (
              <span
                className="absolute inset-y-0 rounded-[3px] bg-cuda"
                style={{ left: pct(finish), width: pct(t - finish) }}
              />
            )}
          </div>
        </div>

        <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3">
          <span />
          <div className="relative h-4 text-xs text-steel tabular-nums">
            {[0, 1, 2, 3, 4].map((u) => (
              <span
                key={u}
                className="absolute top-0 whitespace-nowrap"
                style={{ left: pct(u), transform: u === 0 ? 'none' : u === UNITS ? 'translateX(-100%)' : 'translateX(-50%)' }}
              >
                {u}
              </span>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-3 text-sm text-steel" aria-live="polite">
        {done ? (
          <>
            All 4 jobs done after{' '}
            <strong className="text-ink">
              {finish} {finish === 1 ? 'unit' : 'units'}
            </strong>
            . The GPU sat idle, waiting for data, for {finish} {finish === 1 ? 'unit' : 'units'}
            {finish < UNITS ? ', then got to work (green).' : '.'}
          </>
        ) : (
          'Working on the batch.'
        )}
      </p>
    </div>
  )
}
