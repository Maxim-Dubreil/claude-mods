import type { ClientSurface, RenderElement } from 'claude-code'

/** Props the hooks module hands to the band: the tip and the active pet's text frames. */
export type TipBandProps = {
  tip: string
  /** Pet frames, one per tick; null when the pet is drawn outside the band (SVG). */
  frames: readonly string[] | null
  /** Pet frame for reduced motion. */
  still: string
}

type BandState = { tick: number }

const TICK_MS = 100
// One animation cycle = 5 s: the pet plays its frames all along, and a shine sweeps the tip once.
const CYCLE = 50
const SWEEP_START = 8
const SWEEP_TICKS = 30
const SHINE_WIDTH = 5

/** Index of the first shining character (may be negative while entering), or null outside the sweep. */
function shineStart(t: number, length: number): number | null {
  const step = t - SWEEP_START
  if (step < 0 || step >= SWEEP_TICKS) return null
  return Math.floor((step / SWEEP_TICKS) * (length + SHINE_WIDTH)) - SHINE_WIDTH
}

/** Animated tip band: the pet's text frames, a pulsing label and a shine sweeping the tip. */
export function TipBand(props: TipBandProps, surface: ClientSurface<BandState>): RenderElement {
  const { Box, Text } = surface.elements
  const isStill = surface.isMotionReduced

  if (surface.state === undefined) {
    surface.setState({ tick: 0 })
    surface.every(TICK_MS, () => {
      // Rest while nobody looks or when the viewer asked for less motion.
      if (!surface.isWindowFocused || surface.isMotionReduced) return
      surface.setState({ tick: (surface.state?.tick ?? 0) + 1 })
    })
  }

  const tick = surface.state?.tick ?? 0
  const t = isStill ? CYCLE - 1 : tick % CYCLE
  const frames = props.frames
  const pet = isStill || frames === null ? props.still : (frames[tick % frames.length] ?? props.still)
  const tip = props.tip
  const from = shineStart(t, tip.length)
  const [before, shine, after] =
    from === null
      ? [tip, '', '']
      : [
          tip.slice(0, Math.max(0, from)),
          tip.slice(Math.max(0, from), Math.max(0, from + SHINE_WIDTH)),
          tip.slice(Math.max(0, from + SHINE_WIDTH)),
        ]
  const isPulseOn = t % 10 < 5

  return (
    <Box flexDirection="row" gap={1}>
      {frames !== null && (
        <Text color="claude" size="footnote" weight="bold" mono>
          {pet}
        </Text>
      )}
      <Text color={isPulseOn ? 'claude' : 'warning'} size="footnote" weight="bold">
        Tip
      </Text>
      <Text size="footnote" wrap="truncate-end">
        <Text>{before}</Text>
        <Text color="claude" weight="bold">{shine}</Text>
        <Text>{after}</Text>
      </Text>
    </Box>
  )
}
