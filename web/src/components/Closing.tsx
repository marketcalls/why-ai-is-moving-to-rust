const NEXT = [
  {
    title: 'The Rust Programming Language',
    text: 'The free official book. Start here.',
    url: 'https://doc.rust-lang.org/book/',
  },
  {
    title: 'Rustlings',
    text: 'Small exercises that teach you to read and fix compiler errors.',
    url: 'https://github.com/rust-lang/rustlings',
  },
  {
    title: 'Rust by Example',
    text: 'Short, runnable examples for every concept.',
    url: 'https://doc.rust-lang.org/rust-by-example/',
  },
  {
    title: 'The PyO3 user guide',
    text: 'For when you want to speed up your own Python code with Rust.',
    url: 'https://pyo3.rs',
  },
]

export function Closing() {
  return (
    <section aria-labelledby="closing-title" className="border-t border-hair py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <h2 id="closing-title" className="sr-only">
          The takeaway
        </h2>
        <blockquote className="max-w-[52rem]">
          <p className="font-casual text-h2 font-extrabold tracking-[-0.015em] text-balance md:text-[2.75rem] md:leading-[1.1]">
            Rust is not replacing Python in AI. It is quietly replacing the C++ underneath it.
          </p>
          <p className="mt-6 max-w-[40rem] text-lead text-steel text-pretty">
            And it is becoming the default choice for the infrastructure that runs AI safely, quickly and at scale.
          </p>
        </blockquote>

        <h3 className="mt-20 font-casual text-h3 font-extrabold">Where to go next</h3>
        <ul className="mt-6 grid gap-px overflow-hidden rounded-xl border border-hair bg-hair sm:grid-cols-2 lg:grid-cols-4">
          {NEXT.map((item) => (
            <li key={item.title} className="bg-paper">
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="block h-full px-5 py-5 transition-colors hover:bg-panel"
              >
                <span className="font-bold underline decoration-hair underline-offset-4">{item.title}</span>
                <span className="mt-1 block text-sm text-steel">{item.text}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
