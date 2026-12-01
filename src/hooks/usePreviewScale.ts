import { useLayoutEffect, useRef, useState } from 'react'
import { fitScale, previewScale } from '../lib/previewScale'

const px = (value: string) => Number.parseFloat(value) || 0

/**
 * Scale for the signature inside the preview. `frame` is the box the mock email sits in, `message`
 * the mock email, `slot` the space for the signature and `signature` the zoomed signature itself.
 * Height is only fitted when the frame's height comes from the screen rather than from its content.
 * A fluid signature is laid out at the width available, so it is never scaled.
 */
export function usePreviewScale(fitHeight: boolean, fluid = false) {
  const frameRef = useRef<HTMLDivElement>(null)
  const messageRef = useRef<HTMLDivElement>(null)
  const slotRef = useRef<HTMLDivElement>(null)
  const signatureRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)

  useLayoutEffect(() => {
    const frame = frameRef.current
    const message = messageRef.current
    const slot = slotRef.current
    const signature = signatureRef.current
    if (!frame || !message || !slot || !signature) return

    const measure = () => {
      if (fluid) {
        setScale(1)
        return
      }
      if (!fitHeight) {
        setScale(previewScale(slot.clientWidth))
        return
      }
      const style = getComputedStyle(frame)
      const aroundSignature = message.offsetHeight - slot.offsetHeight
      const available = frame.clientHeight - px(style.paddingTop) - px(style.paddingBottom) - aroundSignature - 1
      const applied = Number(signature.style.zoom) || 1
      const naturalHeight = signature.getBoundingClientRect().height / applied
      setScale(fitScale(slot.clientWidth, available, naturalHeight))
    }

    measure()
    const observer = new ResizeObserver(measure)
    // the message grows and shrinks with the signature, including when its images finish loading
    for (const element of [frame, message, slot]) observer.observe(element)
    return () => observer.disconnect()
  }, [fitHeight, fluid])

  return { frameRef, messageRef, slotRef, signatureRef, scale }
}
