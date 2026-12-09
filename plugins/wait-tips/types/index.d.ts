declare module 'claude-code' {
  interface PluginState {
    'wait-tips': { index: number; userTips: string[]; learnedTips: string[]; pet: string }
  }
}
