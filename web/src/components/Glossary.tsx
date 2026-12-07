import { useId, useState } from 'react'
import { useApi, type Term } from '../lib/api'
import { Loadable, Section } from './ui'

export function Glossary() {
  const state = useApi<Term[]>('/api/glossary')
  return (
    <Section
      id="glossary"
      title="Rust and AI words, in plain English"
      intro="Every term this page uses, explained without jargon. Type to filter."
    >
      <Loadable state={state} minHeight="36rem">
        {(terms) => <GlossaryBody terms={terms} />}
      </Loadable>
    </Section>
  )
}

function GlossaryBody({ terms }: { terms: Term[] }) {
  const [query, setQuery] = useState('')
  const inputId = useId()
  const q = query.trim().toLowerCase()
  const shown = q
    ? terms.filter((t) => t.term.toLowerCase().includes(q) || t.plain.toLowerCase().includes(q))
    : terms

  return (
    <>
      <label htmlFor={inputId} className="block text-base font-semibold">
        Find a term
      </label>
      <input
        id={inputId}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="For example: borrow, GIL, SIMD"
        autoComplete="off"
        className="mt-2 w-full max-w-md rounded-lg border border-hair bg-panel px-4 py-2.5 text-base placeholder:text-steel/70 focus:border-ink focus:outline-none focus-visible:outline-3 focus-visible:outline-ink"
      />
      <p className="sr-only" aria-live="polite">
        {shown.length} of {terms.length} terms shown.
      </p>

      {shown.length === 0 ? (
        <div className="mt-8 rounded-xl bg-wash/60 p-6">
          <p className="font-semibold">No term matches "{query.trim()}".</p>
          <p className="mt-1 text-base text-steel">
            Try a shorter word, such as "memory" or "thread", or{' '}
            <button type="button" onClick={() => setQuery('')} className="font-semibold text-ink underline">
              clear the search
            </button>
            .
          </p>
        </div>
      ) : (
        <dl className="mt-8 grid gap-x-12 md:grid-cols-2">
          {shown.map((t) => (
            <div key={t.term} className="border-t border-hair py-4">
              <dt className="font-bold">{t.term}</dt>
              <dd className="mt-1 text-base text-steel text-pretty">{t.plain}</dd>
            </div>
          ))}
        </dl>
      )}
    </>
  )
}
