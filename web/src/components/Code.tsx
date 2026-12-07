import type { ReactNode } from 'react'
import type { CodeSample, Lang } from '../lib/api'
import { LANG } from '../lib/layers'

const KEYWORDS: Record<Lang, Set<string>> = {
  rust: new Set([
    'fn', 'let', 'mut', 'use', 'struct', 'pub', 'impl', 'for', 'in', 'return', 'match',
    'if', 'else', 'move', 'mod', 'const', 'static', 'self', 'Self', 'as', 'where',
  ]),
  python: new Set(['import', 'from', 'def', 'return', 'for', 'in', 'if', 'else', 'print', 'class']),
  cpp: new Set(['int', 'return', 'auto', 'const', 'for', 'if', 'else', 'void', 'struct']),
  // Shell lines bold their first word (the command) instead.
  shell: new Set(),
}

function commentStart(line: string, lang: Lang): number {
  if (lang === 'rust' || lang === 'cpp') return line.indexOf('//')
  if (lang === 'python') {
    // A # outside of a string starts a comment (good enough for our samples).
    let inString: string | null = null
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (inString) {
        if (ch === inString) inString = null
      } else if (ch === '"' || ch === "'") {
        inString = ch
      } else if (ch === '#') {
        return i
      }
    }
  }
  return -1
}

function highlightCode(source: string, lang: Lang): ReactNode[] {
  const keywords = KEYWORDS[lang]
  return source.split('\n').map((line, lineIndex) => {
    const cut = commentStart(line, lang)
    const code = cut >= 0 ? line.slice(0, cut) : line
    const comment = cut >= 0 ? line.slice(cut) : ''

    const parts = code.split(/(\b[A-Za-z_]+\b)/g).map((part, i) =>
      keywords.has(part) || (lang === 'shell' && i === 1) ? (
        <span key={i} className="font-bold">
          {part}
        </span>
      ) : (
        part
      ),
    )

    return (
      <span key={lineIndex} className="block min-h-[1lh]">
        {parts}
        {comment && <span className="text-steel italic">{comment}</span>}
      </span>
    )
  })
}

export function CodeBlock({ sample, showCaption = true }: { sample: CodeSample; showCaption?: boolean }) {
  const lang = LANG[sample.language]
  return (
    <figure className="min-w-0">
      {showCaption && <figcaption className="mb-2 text-base font-semibold">{sample.caption}</figcaption>}
      <div className="overflow-hidden rounded-lg border border-hair bg-panel">
        <div className="flex items-center gap-2 border-b border-hair px-4 py-2 text-sm text-steel">
          <span aria-hidden="true" className={`h-3 w-1.5 rounded-full ${lang.swatch}`} />
          <span className="font-code">{sample.filename}</span>
          <span className="ml-auto">{lang.name}</span>
        </div>
        <pre className="overflow-x-auto px-4 py-3.5 font-code text-[0.875rem] leading-[1.6]">
          <code>{highlightCode(sample.code, sample.language)}</code>
        </pre>
      </div>
    </figure>
  )
}

/** Compiler output, shown the way a terminal would show it. */
export function Terminal({ output, label = 'cargo build' }: { output: string; label?: string }) {
  const lines = output.split('\n').map((line, i) => {
    if (line.startsWith('error')) {
      const colon = line.indexOf(':')
      return (
        <span key={i} className="block whitespace-pre-wrap">
          <span className="font-bold text-term-error">{line.slice(0, colon + 1)}</span>
          <span className="font-bold">{line.slice(colon + 1)}</span>
        </span>
      )
    }
    const trimmed = line.trimStart()
    if (trimmed.startsWith('= help')) {
      return (
        <span key={i} className="block whitespace-pre-wrap text-term-help">
          {line}
        </span>
      )
    }
    if (trimmed.startsWith('-->')) {
      return (
        <span key={i} className="block text-term-dim">
          {line}
        </span>
      )
    }

    // Split off the line-number gutter, e.g. "3 | " or "  | ".
    const [, gutter = '', rest = line] = line.match(/^(\s*\d*\s*\|\s?)?(.*)$/) ?? []
    // Underline rows: ^^^ marks the error, --- marks related code.
    if (/^\s*[\^-]+/.test(rest)) {
      return (
        <span key={i} className="block">
          <span className="text-term-dim">{gutter}</span>
          <span className={rest.includes('^') ? 'text-term-error' : 'text-term-help'}>{rest}</span>
        </span>
      )
    }
    return (
      <span key={i} className="block">
        <span className="text-term-dim">{gutter}</span>
        {rest}
      </span>
    )
  })

  return (
    <div className="overflow-hidden rounded-lg bg-term text-term-text">
      <div className="border-b border-white/10 px-4 py-2 font-code text-sm text-term-dim">$ {label}</div>
      <pre className="overflow-x-auto px-4 py-3.5 font-code text-[0.8125rem] leading-[1.6]">
        <code>{lines}</code>
      </pre>
    </div>
  )
}
