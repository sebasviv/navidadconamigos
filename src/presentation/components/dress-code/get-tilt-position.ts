export function getTiltPosition(
  clientX: number,
  clientY: number,
  bounds: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>,
) {
  if (bounds.width === 0 || bounds.height === 0) return { x: 0, y: 0 }

  const clamp = (value: number) => Math.max(-1, Math.min(1, value))
  return {
    x: clamp(((clientX - bounds.left) / bounds.width) * 2 - 1),
    y: clamp(((clientY - bounds.top) / bounds.height) * 2 - 1),
  }
}
