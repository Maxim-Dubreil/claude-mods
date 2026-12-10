import { cat } from './cat.js'
import { kitty } from './kitty.js'
import type { Pet } from './pet.js'
import { sparkle } from './sparkle.js'

/** Every pet `/tip pet` can pick, in the order it lists them. */
export const PETS: readonly Pet[] = [sparkle, cat, kitty]

export const DEFAULT_PET: Pet = sparkle

/** The pet named `id`, if there is one. */
export function petById(id: string): Pet | undefined {
  return PETS.find(pet => pet.id === id)
}

/** The pet named `id`, or the default when none has that name (e.g. a pet removed since it was chosen). */
export function findPet(id: string): Pet {
  return petById(id) ?? DEFAULT_PET
}
