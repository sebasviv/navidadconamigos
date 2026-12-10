import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AudioPlayer from './AudioPlayer'

describe('AudioPlayer', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('tries playback once on downward scroll, without restarting after a manual pause', () => {
    vi.stubGlobal('scrollY', 100)
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
    render(<AudioPlayer />)
    const audio = screen.getByLabelText<HTMLAudioElement>(
      'Reproductor de música de la invitación',
    )
    expect(audio).toHaveAttribute('preload', 'none')
    expect(play).not.toHaveBeenCalled()
    vi.stubGlobal('scrollY', 50)
    fireEvent.scroll(window)
    expect(play).not.toHaveBeenCalled()
    vi.stubGlobal('scrollY', 60)
    fireEvent.scroll(window)
    expect(play).toHaveBeenCalledOnce()
    fireEvent.play(audio)
    Object.defineProperty(audio, 'paused', { configurable: true, value: false })
    vi.spyOn(audio, 'pause').mockImplementation(() => fireEvent.pause(audio))
    fireEvent.click(screen.getByRole('button', { name: 'Pausar música' }))
    vi.stubGlobal('scrollY', 80)
    fireEvent.scroll(window)
    expect(play).toHaveBeenCalledOnce()
    expect(
      screen.getByRole('button', { name: 'Reproducir música' }),
    ).toBeInTheDocument()
  })

  it('allows the listener to play and pause before scrolling without restarting automatically', () => {
    vi.stubGlobal('scrollY', 0)
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
    render(<AudioPlayer />)
    const audio = screen.getByLabelText<HTMLAudioElement>(
      'Reproductor de música de la invitación',
    )
    expect(audio).toHaveAttribute('preload', 'none')
    expect(play).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir música' }))
    expect(play).toHaveBeenCalledOnce()
    fireEvent.play(audio)
    Object.defineProperty(audio, 'paused', { configurable: true, value: false })
    const pause = vi
      .spyOn(audio, 'pause')
      .mockImplementation(() => fireEvent.pause(audio))
    fireEvent.click(screen.getByRole('button', { name: 'Pausar música' }))
    expect(pause).toHaveBeenCalledOnce()
    vi.stubGlobal('scrollY', 50)
    fireEvent.scroll(window)
    expect(play).toHaveBeenCalledOnce()
    expect(
      screen.getByRole('button', { name: 'Reproducir música' }),
    ).toBeInTheDocument()
  })

  it('reports blocked scroll autoplay and allows a manual retry', async () => {
    vi.stubGlobal('scrollY', 0)
    const play = vi
      .spyOn(HTMLMediaElement.prototype, 'play')
      .mockRejectedValueOnce(new DOMException('Playback blocked', 'NotAllowedError'))
      .mockResolvedValue()
    render(<AudioPlayer />)
    vi.stubGlobal('scrollY', 50)
    fireEvent.scroll(window)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El navegador bloqueó la reproducción.',
    )
    vi.stubGlobal('scrollY', 100)
    fireEvent.scroll(window)
    expect(play).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir música' }))
    expect(play).toHaveBeenCalledTimes(2)
  })

  it.each([
    ['NotAllowedError', 'El navegador bloqueó la reproducción.'],
    ['NotSupportedError', 'No se pudo reproducir la música.'],
  ])('reports %s on a user-initiated playback failure', async (errorName, message) => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(
      new DOMException('Playback failed', errorName),
    )
    render(<AudioPlayer />)
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir música' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(
      screen.getByRole('button', { name: 'Reproducir música' }),
    ).toBeInTheDocument()
  })

  it('ignores a rejected playback request after the listener cancels it', async () => {
    let rejectPlay: (reason: DOMException) => void = () => {}
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(
      () =>
        new Promise<void>((_resolve, reject) => {
          rejectPlay = reject
        }),
    )
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
    render(<AudioPlayer />)
    fireEvent.click(screen.getByRole('button', { name: 'Reproducir música' }))
    fireEvent.click(screen.getByRole('button', { name: 'Pausar música' }))
    await act(async () => rejectPlay(new DOMException('Interrupted', 'AbortError')))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
