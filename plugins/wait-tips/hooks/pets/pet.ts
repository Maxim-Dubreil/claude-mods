/** A companion drawn in the tip band. */
export type Pet = {
  /** Name typed in `/tip pet <id>`. */
  id: string
  /** One line shown by `/tip pet`. */
  label: string
  /** Text frames, one per 100 ms tick, looped. Absent: `still` alone. */
  frames?: readonly string[]
  /** Text shown with reduced motion, on surfaces with no animated region (mobile, VS Code), and for an SVG pet where SVG isn't drawn. */
  still: string
  /** Self-animated SVG (CSS keyframes) drawn on desktop at the right of the band, in place of the text frames. */
  svg?: { source: string; width: number; height: number }
}
