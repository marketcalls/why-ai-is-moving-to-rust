import type { ReactNode } from 'react'
import type { ApiState } from '../lib/api'

export const buttonPrimary =
  'inline-flex items-center justify-center rounded-full bg-ink px-5 py-2.5 text-base font-semibold text-panel transition-colors hover:bg-ink/85 disabled:cursor-not-allowed disabled:opacity-50'

export const buttonSecondary =
  'inline-flex items-center justify-center rounded-full border border-ink/25 bg-transparent px-5 py-2.5 text-base font-semibold text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-50'

export const buttonSmall =
  'inline-flex items-center justify-center rounded-full border border-ink/25 px-3.5 py-1.5 text-sm font-semibold text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40'

export function Section({
  id,
  title,
  intro,
  children,
}: {
  id: string
  title: string
  intro?: ReactNode
  children: ReactNode
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="border-t border-hair py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <header className="max-w-[40rem]">
          <h2 id={`${id}-title`} className="font-casual text-h2 font-extrabold tracking-[-0.015em] text-balance">
            {title}
          </h2>
          {intro && <p className="mt-4 text-lead text-steel text-pretty">{intro}</p>}
        </header>
        <div className="mt-12">{children}</div>
      </div>
    </section>
  )
}

/** Render API data once it arrives, with a quiet loading state and a useful error. */
export function Loadable<T>({
  state,
  minHeight = '12rem',
  children,
}: {
  state: ApiState<T>
  minHeight?: string
  children: (data: T) => ReactNode
}) {
  if (state.data !== undefined) return <>{children(state.data)}</>

  if (state.error) {
    return (
      <div role="alert" className="rounded-xl border border-critical/40 bg-panel p-5" style={{ minHeight }}>
        <p className="font-semibold">This part of the page did not load.</p>
        <p className="mt-1 text-base text-steel">{state.error}</p>
        <button type="button" onClick={state.retry} className={`${buttonSmall} mt-4`}>
          Try again
        </button>
      </div>
    )
  }

  return (
    <div aria-busy="true" className="rounded-xl bg-wash/60" style={{ minHeight }}>
      <span className="sr-only">Loading from the server</span>
    </div>
  )
}

export function Swatch({ className, size = 'size-3' }: { className: string; size?: string }) {
  return <span aria-hidden="true" className={`inline-block shrink-0 rounded-[3px] ${size} ${className}`} />
}
