# claude-mods

My Claude Code mods, packaged as a plugin marketplace.

| Mod | What it does |
| --- | --- |
| [`topic-quotes`](#topic-quotes) | Per-topic buttons on Claude's replies: quote a topic's title, or open a side thread about it in a pane. |

## topic-quotes

When a reply covers several topics, Claude opens each one with a `<!-- topic: id -->` marker and a `##` heading. The mod draws each topic in its own coloured frame, with two buttons:

- **Citer** appends the topic's title to the prompt box as a quote (`> **Title**`), so your answer says which topic it is about.
- **Annexe** opens a side pane for questions about that topic only. They are answered apart from the main thread, which they leave unchanged.

A topic keeps its colour when it comes back in a later reply.

Desktop app:

![Three topic blocks in the Claude desktop app, each with its own tint and the Citer and Annexe buttons](docs/screenshots/topic-quotes/desktop-blocks.png)

Terminal: the frame takes the topic's colour, and the next prompt quotes the first topic after a click on **Citer**.

![The same three topic blocks in a Claude Code terminal session, with rounded coloured frames and the next prompt quoting the first topic](docs/screenshots/topic-quotes/terminal-blocks.svg)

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
