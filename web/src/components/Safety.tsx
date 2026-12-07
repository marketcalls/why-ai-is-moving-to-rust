import { useState } from 'react'
import { useApi, type Meter, type Safety as SafetyData } from '../lib/api'
import { CodeBlock, Terminal } from './Code'
import { Loadable, Section, buttonSmall } from './ui'

export function Safety() {
  const state = useApi<SafetyData>('/api/safety')
  return (
    <Section
      id="safety"
      title="The 70% problem"
      intro="C++ is fast, but serious memory mistakes can still compile without a warning. Smart pointers and modern tools catch many of them, but they do not guarantee memory safety. These are not rare slip-ups."
    >
      <Loadable state={state} minHeight="60rem">
        {(data) => <SafetyBody data={data} />}
      </Loadable>
    </Section>
  )
}

function SafetyBody({ data }: { data: SafetyData }) {
  return (
    <>
      <div className="space-y-8">
        {data.meters.map((m) => (
          <MeterRow key={m.who} meter={m} />
        ))}
      </div>
      <p className="mt-8 max-w-[40rem] text-steel text-pretty">
        These are experienced engineers who have written careful C++ for decades, and they still get caught. Rust
        takes a different approach: instead of letting these mistakes blow up while the program runs, it turns them
        into compile errors.
      </p>

      <h3 className="mt-20 font-casual text-h3 font-extrabold">Watch a memory bug happen</h3>
      <p className="mt-2 max-w-[40rem] text-steel text-pretty">{data.analogy}</p>
      <MemoryStepper steps={data.whatHappens} />

      <h3 className="mt-20 font-casual text-h3 font-extrabold">Same mistake, two languages</h3>
      <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:gap-8">
        <div className="min-w-0">
          <CodeBlock sample={data.cpp} />
          <Outcome tone="critical" label="Bug ships">
            {data.cppResult}
          </Outcome>
        </div>
        <div className="min-w-0">
          <CodeBlock sample={data.rust} />
          <div className="mt-3">
            <Terminal output={data.compilerOutput} label="rustc main.rs" />
          </div>
          <Outcome tone="ink" label="Caught by the compiler">
            {data.rustResult}
          </Outcome>
        </div>
      </div>
      <p className="mt-6 max-w-[40rem] text-base text-steel">
        The Rust compiler error is real, copied from rustc. Rust&apos;s borrow checker sees that{' '}
        <code className="font-code">first</code> is still in use while the list changes, and stops the build.
      </p>
    </>
  )
}

function MeterRow({ meter }: { meter: Meter }) {
  return (
    <div className="grid items-center gap-x-8 gap-y-2 md:grid-cols-[11rem_minmax(0,1fr)_5rem]">
      <p className="font-bold">{meter.who}</p>
      <div
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={meter.percent}
        aria-label={`${meter.who}: ${meter.percent}% ${meter.what}`}
        className="h-3 overflow-hidden rounded-full bg-critical-track"
      >
        <div className="h-full rounded-full bg-critical" style={{ width: `${meter.percent}%` }} />
      </div>
      <p className="order-first font-casual text-h3 font-extrabold md:order-none">{meter.percent}%</p>
      <p className="text-base text-steel md:col-span-2 md:col-start-2">
        {meter.percent}% {meter.what}: about {Math.round(meter.percent / 10)} in every 10.{' '}
        <span className="text-sm">Source: {meter.source}.</span>
      </p>
    </div>
  )
}

function Outcome({ tone, label, children }: { tone: 'critical' | 'ink'; label: string; children: string }) {
  return (
    <div className="mt-4 grid grid-cols-[4px_minmax(0,1fr)] gap-4">
      <span aria-hidden="true" className={`rounded-full ${tone === 'critical' ? 'bg-critical' : 'bg-ink'}`} />
      <p className="text-base">
        <strong>{label}.</strong> {children}
      </p>
    </div>
  )
}

const OLD = [90, 85, 77]
const NEW = [90, 85, 77, 60]

function MemoryStepper({ steps }: { steps: string[] }) {
  const [step, setStep] = useState(0)
  const moved = step >= 1
  const dangling = step >= 2

  return (
    <div className="mt-8 grid gap-8 rounded-2xl border border-hair bg-panel p-6 md:p-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-12">
      <div aria-hidden="true" className="min-w-0 space-y-9 pt-2">
        <div>
          <p className="text-sm text-steel">Old block of memory</p>
          <div className="relative mt-11 flex gap-1.5">
            <div className="absolute -top-10 left-0 flex flex-col items-center">
              <span
                className={`rounded-md border-2 px-2 py-0.5 font-code text-sm font-semibold transition-colors ${
                  dangling ? 'border-critical bg-critical-track' : 'border-ink bg-panel'
                }`}
              >
                first
              </span>
              <span className={`h-3 w-0.5 ${dangling ? 'bg-critical' : 'bg-ink'}`} />
            </div>
            {OLD.map((n) => (
              <span
                key={n}
                className={`grid h-12 w-14 place-items-center rounded-md font-code text-base transition-colors duration-500 ${
                  moved ? 'bg-wash text-steel/60 line-through' : 'bg-paper font-semibold'
                }`}
              >
                {n}
              </span>
            ))}
            <span
              className={`self-center pl-2 text-sm font-semibold text-critical transition-opacity duration-500 ${
                moved ? 'opacity-100' : 'opacity-0'
              }`}
            >
              freed
            </span>
          </div>
        </div>

        <div className={`transition-opacity duration-500 ${moved ? 'opacity-100' : 'opacity-0'}`}>
          <p className="text-sm text-steel">New, bigger block of memory</p>
          <div className="mt-2 flex gap-1.5">
            {NEW.map((n, i) => (
              <span
                key={n}
                className={`grid h-12 w-14 place-items-center rounded-md bg-paper font-code text-base font-semibold ${
                  i === NEW.length - 1 ? 'shadow-[inset_0_0_0_2px_var(--color-ink)]' : ''
                }`}
              >
                {n}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="min-w-0">
        <ol className="space-y-4">
          {steps.map((text, i) => (
            <li
              key={text}
              aria-current={i === step ? 'step' : undefined}
              className={`grid grid-cols-[2rem_minmax(0,1fr)] gap-3 transition-opacity duration-300 ${
                i <= step ? 'opacity-100' : 'opacity-40'
              }`}
            >
              <span
                className={`grid size-8 place-items-center rounded-full text-sm font-bold ${
                  i === step ? 'bg-ink text-panel' : 'bg-wash'
                }`}
              >
                {i + 1}
              </span>
              <p className="pt-0.5 text-base text-pretty">{text}</p>
            </li>
          ))}
        </ol>
        <p className="sr-only" aria-live="polite">
          Step {step + 1} of {steps.length}: {steps[step]}
        </p>
        <div className="mt-6 flex gap-2">
          <button type="button" className={buttonSmall} onClick={() => setStep((s) => s - 1)} disabled={step === 0}>
            Back
          </button>
          <button
            type="button"
            className={buttonSmall}
            onClick={() => setStep((s) => (s + 1) % steps.length)}
          >
            {step === steps.length - 1 ? 'Start over' : 'Next step'}
          </button>
        </div>
      </div>
    </div>
  )
}
