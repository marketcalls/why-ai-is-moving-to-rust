import type { Lang, Layer } from './api'

// One color per layer, used everywhere on the page. Class names are written
// out in full so Tailwind can find them.

export const LAYER: Record<Layer, { name: string; swatch: string }> = {
  python: { name: 'Python', swatch: 'bg-python' },
  cpp: { name: 'C++', swatch: 'bg-cpp' },
  rust: { name: 'Rust', swatch: 'bg-rust' },
  cuda: { name: 'CUDA', swatch: 'bg-cuda' },
  gpu: { name: 'GPU', swatch: 'bg-hw' },
  cpu: { name: 'CPU', swatch: 'bg-hw' },
}

export const LANG: Record<Lang, { name: string; swatch: string }> = {
  rust: { name: 'Rust', swatch: 'bg-rust' },
  python: { name: 'Python', swatch: 'bg-python' },
  cpp: { name: 'C++', swatch: 'bg-cpp' },
  shell: { name: 'Terminal', swatch: 'bg-hw' },
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
