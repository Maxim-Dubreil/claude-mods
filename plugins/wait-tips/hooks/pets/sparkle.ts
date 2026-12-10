import type { Pet } from './pet.js'

/** Claude-style sparkle that grows then shrinks: a full breath every second. */
export const sparkle: Pet = {
  id: 'sparkle',
  label: 'Étincelle façon Claude qui respire',
  frames: ['·', '✢', '✳', '✶', '✻', '✽', '✻', '✶', '✳', '✢'],
  still: '✻',
}
