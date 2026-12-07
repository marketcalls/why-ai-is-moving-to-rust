import { Closing } from './components/Closing'
import { Glossary } from './components/Glossary'
import { Hero } from './components/Hero'
import { LiveStats } from './components/LiveStats'
import { Quiz } from './components/Quiz'
import { Reasons } from './components/Reasons'
import { Safety } from './components/Safety'
import { SiteHeader } from './components/SiteHeader'
import { Timeline } from './components/Timeline'
import { Toolbox } from './components/Toolbox'
import { TwoLayers } from './components/TwoLayers'
import { useLiveStats } from './lib/api'

export default function App() {
  const stats = useLiveStats()

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-panel"
      >
        Skip to content
      </a>
      <SiteHeader stats={stats} />
      <main id="main">
        <Hero />
        <Timeline />
        <TwoLayers />
        <Safety />
        <Reasons />
        <Toolbox />
        <Glossary />
        <Quiz />
        <Closing />
        <LiveStats stats={stats} />
      </main>
      <footer className="bg-ink text-panel/60">
        <div className="mx-auto max-w-6xl border-t border-panel/10 px-5 py-8 text-sm md:px-8">
          Under the Hood. Built with Axum, React and Tailwind CSS. Content adapted from a talk on why AI providers are
          moving to Rust.
        </div>
      </footer>
    </>
  )
}
