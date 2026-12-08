/** One exchange line of a side thread: who wrote it and its markdown. */
export type SideMessage = { role: 'user' | 'claude'; text: string }

/** The side pane's state: the topic shown, each topic's thread, and whether a reply is awaited. */
export type SideState = {
  current: string | null
  threads: Record<string, SideMessage[]>
  isWaiting: boolean
}

/** Each topic id's palette index, in order of first appearance in the conversation. */
export type TopicColors = Record<string, number>

declare module 'claude-code' {
  interface PluginState {
    'topic-quotes': { side: Shaped<SideState>; colors: Shaped<TopicColors> }
  }
}
