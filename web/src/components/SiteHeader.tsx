import { useEffect, useState } from 'react'
import type { ServerStats } from '../lib/api'
import { formatMicros } from './LiveStats'

const LINKS = [
  { id: 'timeline', label: 'Timeline' },
  { id: 'layers', label: 'Two layers' },
  { id: 'safety', label: 'Safety' },
  { id: 'reasons', label: 'Four reasons' },
  { id: 'toolbox', label: 'Toolbox' },
  { id: 'glossary', label: 'Glossary' },
  { id: 'quiz', label: 'Quiz' },
]

function useActiveSection(ids: string[]): string | null {
  const [active, setActive] = useState<string | null>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id)
        }
      },
      // A section counts as current when it crosses the upper middle of the screen.
      { rootMargin: '-35% 0px -60% 0px' },
    )
    const attach = () => {
      ids.forEach((id) => {
        const el = document.getElementById(id)
        if (el) observer.observe(el)
      })
    }
    attach()
    // Sections render before their data arrives, but attach again in case.
    const timer = window.setTimeout(attach, 1500)
    return () => {
      window.clearTimeout(timer)
      observer.disconnect()
    }
  }, [ids])

  return active
}

const IDS = LINKS.map((l) => l.id)

export function SiteHeader({ stats }: { stats: ServerStats | undefined }) {
  const active = useActiveSection(IDS)

  return (
    <header className="sticky top-0 z-30 border-b border-hair bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-5 py-3 md:gap-8 md:px-8">
        <a href="#top" className="font-casual text-lg font-black tracking-[-0.01em] whitespace-nowrap">
          Under the Hood
        </a>
        <nav aria-label="Sections" className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:none]">
          <ul className="flex gap-1 whitespace-nowrap">
            {LINKS.map((link) => (
              <li key={link.id}>
                <a
                  href={`#${link.id}`}
                  aria-current={active === link.id ? 'location' : undefined}
                  className={`block rounded-full px-3 py-1.5 text-sm font-semibold transition-colors ${
                    active === link.id ? 'bg-ink text-panel' : 'text-steel hover:bg-wash hover:text-ink'
                  }`}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <a
          href="#live"
          className="hidden items-center gap-2 rounded-full border border-hair px-3 py-1.5 text-sm whitespace-nowrap text-steel transition-colors hover:border-ink hover:text-ink lg:inline-flex"
        >
          <span aria-hidden="true" className="size-2 rounded-full bg-rust" />
          {stats ? (
            <>
              Axum reply <strong className="text-ink tabular-nums">{formatMicros(stats.p50Micros)}</strong>
            </>
          ) : (
            'Live server stats'
          )}
        </a>
      </div>
    </header>
  )
}
