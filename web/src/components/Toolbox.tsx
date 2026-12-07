import { useState } from 'react'
import { useApi, type Toolbox as ToolboxData } from '../lib/api'
import { Loadable, Section, Swatch } from './ui'

export function Toolbox() {
  const state = useApi<ToolboxData>('/api/toolbox')
  return (
    <Section
      id="toolbox"
      title="Rust is already in your toolbox"
      intro="This is not theory. If you use Python for AI, you probably run Rust every day without noticing. Every tool below has Rust doing the heavy lifting."
    >
      <Loadable state={state} minHeight="40rem">
        {(data) => <ToolboxBody data={data} />}
      </Loadable>
    </Section>
  )
}

function ToolboxBody({ data }: { data: ToolboxData }) {
  const [category, setCategory] = useState<string | null>(null)
  const shown = category ? data.tools.filter((t) => t.category === category) : data.tools
  const count = (c: string) => data.tools.filter((t) => t.category === c).length

  const chip = (active: boolean) =>
    `rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${
      active ? 'bg-ink text-panel' : 'bg-wash text-ink hover:bg-hair'
    }`

  return (
    <>
      <div role="group" aria-label="Filter by what the tool does" className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={category === null} onClick={() => setCategory(null)} className={chip(category === null)}>
          All {data.tools.length}
        </button>
        {data.categories.map((c) => (
          <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)} className={chip(category === c)}>
            {c} {count(c)}
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        Showing {shown.length} of {data.tools.length} tools.
      </p>

      <ul className="mt-8 border-b border-hair">
        {shown.map((tool) => (
          <li
            key={tool.name}
            className="grid gap-x-8 gap-y-1.5 border-t border-hair py-5 md:grid-cols-[13rem_minmax(0,1fr)_15rem]"
          >
            <div>
              <a
                href={tool.url}
                target="_blank"
                rel="noreferrer"
                className="font-bold underline decoration-hair underline-offset-4 transition-colors hover:decoration-ink"
              >
                {tool.name}
              </a>
              <p className="text-sm text-steel">{tool.maker}</p>
            </div>
            <p className="max-w-[36rem] text-base text-pretty">{tool.what}</p>
            <div className="text-sm">
              <p className="inline-flex items-center gap-2 font-semibold">
                <Swatch className="bg-rust" size="size-2.5" />
                {tool.rustPart}
              </p>
              <p className="text-steel">{tool.category}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-6 max-w-[40rem] text-base text-steel text-pretty">
        Notice the pattern: Rust is not replacing Python here. It is replacing the slow or unsafe part underneath, and
        Python users simply get faster tools.
      </p>
    </>
  )
}
