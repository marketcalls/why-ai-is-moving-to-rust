import { useApi, type Timeline as TimelineData, type TimelineEvent } from '../lib/api'
import { Loadable, Section } from './ui'

export function Timeline() {
  const state = useApi<TimelineData>('/api/timeline')
  return (
    <Section
      id="timeline"
      title="Who is moving to Rust"
      intro="It started with a few fast libraries hiding under Python. Now whole companies are moving the systems that run their AI."
    >
      <Loadable state={state} minHeight="48rem">
        {(data) => <TimelineBody data={data} />}
      </Loadable>
    </Section>
  )
}

function Marker({ kind, className = '' }: { kind: TimelineEvent['kind']; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-3 shrink-0 rounded-full ${
        kind === 'company' ? 'bg-rust' : 'border-2 border-rust bg-paper'
      } ${className}`}
    />
  )
}

function groupByWhen(events: TimelineEvent[]): [string, TimelineEvent[]][] {
  const groups = new Map<string, TimelineEvent[]>()
  for (const event of events) {
    const list = groups.get(event.when) ?? []
    list.push(event)
    groups.set(event.when, list)
  }
  return [...groups.entries()]
}

function TimelineBody({ data }: { data: TimelineData }) {
  const groups = groupByWhen(data.events)

  return (
    <>
      <ul aria-label="Legend" className="flex flex-wrap gap-x-7 gap-y-2 text-sm text-steel">
        <li className="inline-flex items-center gap-2">
          <Marker kind="tool" />
          Open-source tool with Rust inside
        </li>
        <li className="inline-flex items-center gap-2">
          <Marker kind="company" />
          Company decision or statement
        </li>
      </ul>

      <ol className="mt-10">
        {groups.map(([when, events]) => (
          <li
            key={when}
            className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 md:grid-cols-[9rem_minmax(0,1fr)] md:gap-x-10"
          >
            <div>
              <span className="block font-casual text-lead font-extrabold tabular-nums md:sticky md:top-24 md:text-h2">
                {when}
              </span>
            </div>
            <ol className="space-y-8 border-l-2 border-hair pb-12 pl-7 md:pl-10">
              {events.map((event) => (
                <li key={event.title} className="relative max-w-[40rem]">
                  <Marker
                    kind={event.kind}
                    className="absolute top-[0.45rem] -left-[calc(1.75rem+7px)] md:-left-[calc(2.5rem+7px)]"
                  />
                  <p className="text-sm text-steel">
                    <span className="sr-only">{event.kind === 'company' ? 'Company decision: ' : 'Open-source tool: '}</span>
                    {event.who}
                  </p>
                  <h3 className="mt-0.5 font-bold">{event.title}</h3>
                  <p className="mt-1 text-base text-steel text-pretty">{event.body}</p>
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ol>
      <p className="mt-2 max-w-[40rem] text-sm text-steel">{data.note}</p>
    </>
  )
}
