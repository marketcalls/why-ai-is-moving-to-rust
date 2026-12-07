import { useApi, type Layers, type Side } from '../lib/api'
import { Loadable, Section, Swatch } from './ui'

export function TwoLayers() {
  const state = useApi<Layers>('/api/layers')
  return (
    <Section
      id="layers"
      title="AI has two layers, and they want different things"
      intro="When you train a model, Python acts as a control panel. It sends the heavy work to C++ and CUDA, which do the number crunching. Python is the steering wheel. C, C++ and CUDA are the engine."
    >
      <Loadable state={state} minHeight="28rem">
        {(data) => (
          <div className="grid overflow-hidden rounded-2xl border border-hair md:grid-cols-2">
            <LayerSide side={data.research} role="The steering wheel" dark={false} swatches={['bg-python']} />
            <LayerSide side={data.systems} role="The engine room" dark swatches={['bg-cpp', 'bg-rust']} />
          </div>
        )}
      </Loadable>
    </Section>
  )
}

function LayerSide({
  side,
  role,
  dark,
  swatches,
}: {
  side: Side
  role: string
  dark: boolean
  swatches: string[]
}) {
  const muted = dark ? 'text-panel/70' : 'text-steel'
  const rule = dark ? 'border-panel/15' : 'border-hair'

  return (
    <div className={`flex flex-col p-7 md:p-10 ${dark ? 'bg-ink text-panel' : 'bg-panel'}`}>
      <p className={`text-sm ${muted}`}>{role}</p>
      <h3 className="mt-1 font-casual text-h2 font-extrabold tracking-[-0.01em]">{side.name}</h3>
      <p className="mt-3 inline-flex items-center gap-2 text-base font-semibold">
        <span className="inline-flex gap-1">
          {swatches.map((s) => (
            <Swatch key={s} className={s} />
          ))}
        </span>
        {side.languages}
      </p>

      <p className={`mt-8 text-sm ${muted}`}>What you want here</p>
      <p className="mt-1 font-casual text-h3 font-bold">{side.goal}</p>
      <ul className="mt-5 space-y-3">
        {side.needs.map((need) => (
          <li key={need} className={`border-t pt-3 text-base ${rule}`}>
            {need}
          </li>
        ))}
      </ul>

      <div aria-hidden="true" className="min-h-8 flex-1" />
      <p className={`border-t pt-5 font-semibold ${rule}`}>{side.verdict}</p>
    </div>
  )
}
