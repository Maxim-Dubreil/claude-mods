# claude-mods

My Claude Code mods, packaged as a plugin marketplace.

| Mod | What it does |
| --- | --- |
| [`topic-quotes`](plugins/topic-quotes) | Per-topic buttons on Claude's replies: quote a topic's title, or open a side thread about it in a pane. |
| [`wait-tips`](plugins/wait-tips) | A rotating tip and an animated pet above the prompt while Claude works; `/tip` adds your own or learns them from your conversations. |

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install topic-quotes --marketplace Maxim-Dubreil/claude-mods
```

Answer `y` to add the marketplace, then pick a scope (user scope = every session).

From a shell:

```bash
claude plugin install topic-quotes --marketplace Maxim-Dubreil/claude-mods
```

In the desktop app (where `/plugin` does not run): click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `Maxim-Dubreil/claude-mods`, then **Add plugin**.

## Adding a mod

Put it in `plugins/<mod-name>/` and add an entry to `.claude-plugin/marketplace.json`.

Screenshots go in `docs/screenshots/<mod-name>/`, outside the plugin folder, so installs do not download them. Bump the mod's `version` in `plugins/<mod-name>/.claude-plugin/plugin.json` with each change.
