export const REVEAL_MUSIC_EXPERIENCE_EVENT = 'reveal-music-experience'

export function revealMusicExperience(): void {
  window.dispatchEvent(new Event(REVEAL_MUSIC_EXPERIENCE_EVENT))
}
