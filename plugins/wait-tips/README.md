# wait-tips

While Claude works on your prompt, a tip shows in a band above the prompt box. The tip changes every 15 seconds and the band goes away when the turn ends.

## What you see

- **A pet** keeping you company (see [Pets](#pets)).
- **A pulsing `Tip` label** and **a shine** that sweeps across the tip text.
- Colors come from the app theme (`claude`, `warning`), so light and dark modes both work.
- The animation pauses when the window loses focus, and stays still if you turned on reduced motion.
- On surfaces without animated regions (mobile, VS Code), you get a still, colored line instead.

## Commands

| Command | What it does |
| --- | --- |
| `/tip add <text>` | Adds your own tip to the rotation. |
| `/tip list` | Lists your tips and the learned ones. |
| `/tip rm <n>` | Removes your tip number `n`. |
| `/tip learn` | Reads your recent conversations and writes tips about what you keep asking. |
| `/tip forget` | Clears the learned tips. |
| `/tip pet [name]` | Lists the pets, or switches to the one named. |

### Pets

| Pet | Look |
| --- | --- |
| `sparkle` (default) | A Claude-style sparkle (`✻`) that grows and shrinks, left of the tip. |
| `cat` | A drawn cat at the right end of the band, batting a ball toward the tip. Desktop only; elsewhere it shows `ᓚᘏᗢ`. |
| `kitty` | A text cat (`=^･ω･^=`) that waves at the tip and blinks. |

Your choice is kept in the mod's local store. Each pet is one file in `hooks/pets/`: add a file and list it in `hooks/pets/index.ts` to add a pet.

### `/tip learn`

- Reads the prompts you typed in your 30 most recent sessions (from your local `~/.claude/projects` transcripts). Tool results and injected tags are skipped.
- Sends those prompts to the model (`sonnet`) and asks for 6 to 12 short tips about what keeps coming back.
- Running it again replaces the previous learned tips.

Your tips and learned tips stay in the mod's local store on your machine. They are never written to this repository, so each install learns from its own conversations.

## Install

See the [repository README](../../README.md). The plugin name is `wait-tips`.

## Develop

```bash
claude plugin validate plugins/wait-tips
```

Run a session with `claude --plugin-dir plugins/wait-tips` (or name the folder in `CLAUDE_CODE_PLUGIN_DIRS`) and the mod reloads when you save a file.
