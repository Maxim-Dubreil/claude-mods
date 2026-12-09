import type { ClientSurface, RenderElement } from 'claude-code'

/** Props the hooks module hands to the band: the tip to show. */
export type TipBandProps = { tip: string }

type BandState = { tick: number }

const TICK_MS = 100
// One animation cycle = 5 s: the cat waves, blinks, and a shine sweeps the tip.
const CYCLE = 50
const WAVE_END = 10
const BLINK_AT = 32
const SWEEP_START = 8
const SWEEP_TICKS = 30
const SHINE_WIDTH = 5

const CAT_IDLE = '=^･ω･^= '
const CAT_WAVE = '=^･ω･^=ﾉ'
const CAT_BLINK = '=^-ω-^= '

function catFrame(t: number): string {
  if (t < WAVE_END) return t % 4 < 2 ? CAT_WAVE : CAT_IDLE
  if (t === BLINK_AT || t === BLINK_AT + 1) return CAT_BLINK
  return CAT_IDLE
}

/** Index of the first shining character (may be negative while entering), or null outside the sweep. */
function shineStart(t: number, length: number): number | null {
  const step = t - SWEEP_START
  if (step < 0 || step >= SWEEP_TICKS) return null
  return Math.floor((step / SWEEP_TICKS) * (length + SHINE_WIDTH)) - SHINE_WIDTH
}

/** Animated tip band: a waving cat, a pulsing label and a shine sweeping the tip. */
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

  const t = isStill ? CYCLE - 1 : (surface.state?.tick ?? 0) % CYCLE
  const tip = props.tip
  const from = shineStart(t, tip.length)
  const to = from === null ? 0 : from + SHINE_WIDTH
  const before = from === null ? tip : tip.slice(0, Math.max(0, from))
  const shine = from === null ? '' : tip.slice(Math.max(0, from), Math.max(0, to))
  const after = from === null ? '' : tip.slice(Math.max(0, to))
  const isPulseOn = t % 10 < 5

  return (
    <Box flexDirection="row" gap={1} borderStyle="round" borderColor="claude" paddingX={1}>
      <Text color="claude" mono>{catFrame(t)}</Text>
      <Text color={isPulseOn ? 'claude' : 'warning'} weight="bold">
        Tip
      </Text>
      <Text wrap="truncate-end">
        <Text>{before}</Text>
        <Text color="claude" weight="bold">{shine}</Text>
        <Text>{after}</Text>
      </Text>
    </Box>
  )
}
