import type { PointerEvent } from 'react'
import type { Stage } from '../ship/stage'

/** Lets the visitor turn the ship with the mouse or a finger. */
export function turning(stage: Stage | undefined) {
  const release = ({ pointerId }: PointerEvent<HTMLElement>) => stage?.release(pointerId)
  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (!stage || (event.target as Element).closest('button, a, li')) return
      event.currentTarget.setPointerCapture(event.pointerId)
      stage.grab(event.pointerId, event.clientX, event.clientY)
    },
    onPointerMove: ({ pointerId, clientX, clientY }: PointerEvent<HTMLElement>) =>
      stage?.follow(pointerId, clientX, clientY),
    onPointerUp: release,
    onPointerCancel: release,
  }
}
