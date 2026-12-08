import { useEffect } from 'react'
import type { AiRequest } from './boardAiWorker'

/** Dispose the worker and both timers whenever this position is abandoned. */
export function useBoardAi<TMove>(
  request: AiRequest | null,
  apply: (move: TMove) => void,
  fallback: () => TMove | null,
) {
  useEffect(() => {
    if (!request) return
    let worker: Worker | undefined
    let watchdog: ReturnType<typeof setTimeout> | undefined
    let active = true

    function finish(move: TMove | null) {
      if (!active) return
      active = false
      worker?.terminate()
      worker = undefined
      clearTimeout(watchdog)
      const selected = move ?? fallback()
      if (selected !== null) apply(selected)
    }

    const timer = setTimeout(() => {
      try {
        worker = new Worker(new URL('./boardAiWorker.ts', import.meta.url), { type: 'module' })
        worker.onmessage = ({ data }: MessageEvent<TMove | null>) => finish(data)
        worker.onerror = (event) => { event.preventDefault(); finish(null) }
        worker.onmessageerror = () => finish(null)
        watchdog = setTimeout(() => finish(null), 500)
        worker.postMessage(request)
      } catch {
        finish(null)
      }
    }, 250)

    return () => {
      active = false
      clearTimeout(timer)
      clearTimeout(watchdog)
      worker?.terminate()
    }
  }, [request, apply, fallback])
}
