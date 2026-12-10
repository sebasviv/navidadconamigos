import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EVENT_CATALOG } from '../../../../data/event-catalog'
import { useLiveSchedule } from './useLiveSchedule'

describe('useLiveSchedule', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('updates from a fresh timestamp and changes set at the exact boundary', () => {
    let now = Date.parse('2026-12-20T09:00:00-05:00')
    const getNow = () => now
    const { result } = renderHook(() =>
      useLiveSchedule(
        EVENT_CATALOG.shared.schedule,
        EVENT_CATALOG.shared.musicSchedule,
        { getNow },
      ),
    )

    expect(result.current.currentSet?.artistName).toBe('IVAN')
    now = Date.parse('2026-12-20T10:00:00-05:00')
    act(() => vi.advanceTimersByTime(1000))

    expect(result.current.currentSet?.artistName).toBe('DCI')
    expect(result.current.completedSetIds.has('ivan-dj-0900')).toBe(true)
  })

  it('recalculates immediately after visibility is restored', () => {
    let hidden = false
    let now = Date.parse('2026-12-20T14:20:00-05:00')
    const hiddenProperty = vi.spyOn(document, 'hidden', 'get')
    hiddenProperty.mockImplementation(() => hidden)
    const getNow = () => now
    const { result } = renderHook(() =>
      useLiveSchedule(
        EVENT_CATALOG.shared.schedule,
        EVENT_CATALOG.shared.musicSchedule,
        { getNow },
      ),
    )

    hidden = true
    act(() => document.dispatchEvent(new Event('visibilitychange')))
    now = Date.parse('2026-12-20T15:20:00-05:00')
    act(() => vi.advanceTimersByTime(10_000))
    expect(result.current.currentSet?.artistName).toBe('DANI BASS')

    hidden = false
    act(() => document.dispatchEvent(new Event('visibilitychange')))
    expect(result.current.currentSet?.artistName).toBe('OVI B2B LUQUE')
  })

  it('cleans its interval and visibility listener on unmount', () => {
    const clearInterval = vi.spyOn(window, 'clearInterval')
    const removeEventListener = vi.spyOn(document, 'removeEventListener')
    const { unmount } = renderHook(() =>
      useLiveSchedule(
        EVENT_CATALOG.shared.schedule,
        EVENT_CATALOG.shared.musicSchedule,
        { getNow: () => Date.parse('2026-12-20T09:00:00-05:00') },
      ),
    )

    unmount()

    expect(clearInterval).toHaveBeenCalled()
    expect(removeEventListener).toHaveBeenCalledWith(
      'visibilitychange',
      expect.any(Function),
    )
  })
})
