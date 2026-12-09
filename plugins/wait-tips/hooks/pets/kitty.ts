import type { Pet } from './pet.js'

const IDLE = '=^･ω･^= '
const WAVE = '=^･ω･^=ﾉ'
const BLINK = '=^-ω-^= '

// 5 s at 100 ms a frame: waves for the first second, blinks once around 3.2 s.
const frames = Array.from({ length: 50 }, (_, t) => {
  if (t < 10) return t % 4 < 2 ? WAVE : IDLE
  if (t === 32 || t === 33) return BLINK
  return IDLE
})

/** A text cat: waves at the tip, then blinks. */
export const kitty: Pet = {
  id: 'kitty',
  label: 'Chat en texte =^･ω･^= qui fait coucou',
  frames,
  still: IDLE,
}
