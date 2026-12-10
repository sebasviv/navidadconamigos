import { describe, expect, it } from 'vitest'
import { getTiltPosition } from './get-tilt-position'

describe('getTiltPosition', () => {
  const bounds = { left: 100, top: 50, width: 200, height: 400 }

  it('maps the center and corners to normalized tilt positions', () => {
    expect(getTiltPosition(200, 250, bounds)).toEqual({ x: 0, y: 0 })
    expect(getTiltPosition(100, 50, bounds)).toEqual({ x: -1, y: -1 })
    expect(getTiltPosition(300, 450, bounds)).toEqual({ x: 1, y: 1 })
  })

  it('clamps positions outside the image and handles empty bounds', () => {
    expect(getTiltPosition(500, -50, bounds)).toEqual({ x: 1, y: -1 })
    expect(getTiltPosition(100, 50, { ...bounds, width: 0 })).toEqual({ x: 0, y: 0 })
  })
})
