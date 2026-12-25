import { useEffect, useState, type RefObject } from 'react'
import type { Stage } from '../ship/stage'

const FILES = '/ship'

/** Nothing without a graphics card, or when the visitor saves data: a picture stands in for the ship. */
function pen(canvas: HTMLCanvasElement) {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } }
  if (connection?.saveData) return null
  return canvas.getContext('webgl2', {
    antialias: false,
    depth: false,
    powerPreference: 'high-performance',
    failIfMajorPerformanceCaveat: true,
  })
}

/** Loads the ship once the page has been drawn, and follows the light or dark mode. */
export function useStage(canvas: RefObject<HTMLCanvasElement | null>) {
  const [stage, setStage] = useState<Stage>()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const root = document.documentElement
    const stop = new AbortController()
    const { signal } = stop
    let current: Stage | undefined

    const start = async () => {
      const context = pen(canvas.current!)
      if (!context) throw new Error('no WebGL')
      const { Stage } = await import('../ship/stage')
      if (signal.aborted) return
      current = new Stage(canvas.current!, {
        context,
        files: FILES,
        still: matchMedia('(prefers-reduced-motion: reduce)').matches,
        onSpace: () => root.classList.add('in-space'),
      })
      const system = matchMedia('(prefers-color-scheme: dark)')
      const follow = () => {
        const dark = root.dataset.theme ? root.dataset.theme === 'dark' : system.matches
        const token = (name: string) => getComputedStyle(root).getPropertyValue(name).trim()
        current!.theme(dark, token('--sky-top'), token('--sky-bottom'))
      }
      follow()
      system.addEventListener('change', follow, { signal })
      const watcher = new MutationObserver(follow)
      watcher.observe(root, { attributeFilter: ['data-theme'] })
      signal.addEventListener('abort', () => watcher.disconnect())
      canvas.current!.addEventListener('webglcontextlost', () => setFailed(true), { signal })
      await current.load()
      if (!signal.aborted) setStage(current)
    }

    start().catch(() => {
      if (signal.aborted) return
      current?.dispose()
      current = undefined
      setFailed(true)
    })
    return () => {
      stop.abort()
      current?.dispose()
      root.classList.remove('in-space')
    }
  }, [canvas])

  return { stage: failed ? undefined : stage, failed }
}
