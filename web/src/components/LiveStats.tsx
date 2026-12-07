import { useState, type KeyboardEvent } from 'react'
import type { ServerStats } from '../lib/api'
import { useWidth } from '../lib/useWidth'

export function formatMicros(us: number): string {
  if (us >= 1000) return `${(us / 1000).toFixed(1)} ms`
  if (us >= 100) return `${Math.round(us)} µs`
  return `${us.toFixed(1)} µs`
}

function formatUptime(seconds: number): string {
  if (seconds < 60) return `${seconds} s`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  return `${hours} h ${minutes % 60} min`
}

export function LiveStats({ stats }: { stats: ServerStats | undefined }) {
  const tiles = stats
    ? [
        { label: 'Requests served', value: stats.requestsServed.toLocaleString('en-US') },
        { label: 'Typical reply (p50)', value: formatMicros(stats.p50Micros) },
        { label: 'Slowest 1 in 100 (p99)', value: formatMicros(stats.p99Micros) },
        { label: 'Server up for', value: formatUptime(stats.uptimeSeconds) },
      ]
    : []

  return (
    <section id="live" aria-labelledby="live-title" className="bg-ink text-panel">
      <div className="mx-auto max-w-6xl px-5 py-20 md:px-8 md:py-24">
        <h2 id="live-title" className="font-casual text-h2 font-extrabold tracking-[-0.015em]">
          This page runs on Rust, too
        </h2>
        <p className="mt-4 max-w-[40rem] text-lead text-panel/75 text-pretty">
          Every section above was loaded from a small Axum server written in Rust. These numbers are measured inside
          that server, live, from the moment a request arrives until its reply is ready. Your network adds time on top.
        </p>

        {stats ? (
          <>
            <dl className="mt-12 grid gap-px overflow-hidden rounded-xl bg-panel/12 sm:grid-cols-2 lg:grid-cols-4">
              {tiles.map((tile) => (
                <div key={tile.label} className="bg-ink p-6">
                  <dt className="text-sm text-panel/70">{tile.label}</dt>
                  <dd className="mt-2 text-h2 font-semibold">{tile.value}</dd>
                </div>
              ))}
            </dl>
            <Sparkline values={stats.recentMicros} />
            <p className="mt-4 text-sm text-panel/60">
              Percentiles cover the last {stats.sampleSize.toLocaleString('en-US')} API requests. Updates every 3 seconds.
            </p>
          </>
        ) : (
          <p className="mt-12 rounded-xl border border-panel/15 p-6 text-panel/75">
            Connecting to the server. If this message stays, start the Axum server with cargo run.
          </p>
        )}
      </div>
    </section>
  )
}

const H = 96
const TOP = 22
const BOTTOM = 22

function Sparkline({ values }: { values: number[] }) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)

  if (values.length < 2) return null

  const max = Math.max(...values) * 1.15
  const stepX = width / (values.length - 1)
  const x = (i: number) => i * stepX
  const y = (v: number) => TOP + H - (v / max) * H
  const line = values.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  const area = `${line} L${x(values.length - 1)},${TOP + H} L0,${TOP + H} Z`
  const lastIndex = values.length - 1
  const shown = hover ?? lastIndex

  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const delta = e.key === 'ArrowRight' ? 1 : -1
    setHover((h) => Math.min(lastIndex, Math.max(0, (h ?? lastIndex) + delta)))
  }

  return (
    <figure className="mt-12">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2 text-base">
        <span className="font-semibold">The last {values.length} API replies</span>
        <span className="text-sm text-panel/70">
          {hover === null ? 'Latest' : `Reply ${hover + 1} of ${values.length}`}:{' '}
          <strong className="text-panel tabular-nums">{formatMicros(values[shown])}</strong>
        </span>
      </figcaption>
      <div ref={ref} className="mt-3">
        <svg
          viewBox={`0 0 ${width} ${TOP + H + BOTTOM}`}
          tabIndex={0}
          role="img"
          aria-label={`Line chart of the last ${values.length} API reply times. Latest ${formatMicros(values[lastIndex])}.`}
          onKeyDown={onKey}
          onBlur={() => setHover(null)}
          onMouseLeave={() => setHover(null)}
          onMouseMove={(e) => {
            const box = e.currentTarget.getBoundingClientRect()
            const svgX = ((e.clientX - box.left) / box.width) * width
            setHover(Math.min(lastIndex, Math.max(0, Math.round(svgX / stepX))))
          }}
          className="block h-auto w-full overflow-visible"
        >
          <line x1={0} x2={width} y1={TOP + H} y2={TOP + H} stroke="rgba(255,255,255,0.14)" strokeWidth={1} />
          <path d={area} fill="var(--color-rust-bright)" fillOpacity={0.1} />
          <path d={line} fill="none" stroke="var(--color-rust-bright)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {hover !== null && (
            <line x1={x(hover)} x2={x(hover)} y1={TOP - 6} y2={TOP + H} stroke="rgba(255,255,255,0.45)" strokeWidth={1} />
          )}
          <circle
            cx={x(shown)}
            cy={y(values[shown])}
            r={4}
            fill="var(--color-rust-bright)"
            stroke="var(--color-ink)"
            strokeWidth={2}
          />
          <text x={0} y={TOP + H + 16} fontSize={12} fill="rgba(255,255,255,0.6)">
            Older
          </text>
          <text x={width} y={TOP + H + 16} fontSize={12} textAnchor="end" fill="rgba(255,255,255,0.6)">
            Newest
          </text>
        </svg>
      </div>
    </figure>
  )
}
