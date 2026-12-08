import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { SideMessage, SideState, TopicColors } from '../types'

const PANE = 'topic-side'
const EMPTY_SIDE: SideState = { current: null, threads: {}, isWaiting: false }
// Change the tag when SideState's fields change: it declines what an earlier version stored.
const side = atom({ plugin: 'topic-quotes', key: 'side' } as const, EMPTY_SIDE, { shape: 'side-1' })
const colors = atom({ plugin: 'topic-quotes', key: 'colors' } as const, {} as TopicColors, { shape: 'colors-1' })

// Pastel hues; green is left out, kept for the "answered" status.
const PALETTE = ['#F4A261', '#7FB3D5', '#C39BD3', '#F1948A', '#F7DC6F'] as const
// ~13% opacity: the tint blends with the light or dark background behind it, so text stays readable on both.
const TINT_ALPHA = '22'

/** A topic's pastel hue: its assigned slot, or a hash of its id while it has none yet (a reply still streaming). */
export const colorFor = (id: string, assigned: TopicColors): string => {
  const slot = assigned[id] ?? [...id].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) >>> 0, 7)

  return PALETTE[slot % PALETTE.length] ?? PALETTE[0]
}

/** `assigned` with each new topic id of `text` given the next slot, in order of appearance. */
export const assignColors = (text: string, assigned: TopicColors): TopicColors => {
  const next = { ...assigned }

  for (const { id } of parse(text).sections) {
    if (next[id] === undefined) {
      next[id] = Object.keys(next).length
    }
  }

  return next
}

/** The prompt a side question is forked with: the topic, the thread so far, then the question. */
export const sidePrompt = (title: string, thread: readonly SideMessage[], question: string): string => {
  const history = thread.map(m => `${m.role === 'user' ? 'Person' : 'You'}: ${m.text}`).join('\n\n')

  return [
    `Side thread about the topic « ${title} » of this conversation. It is separate from the main thread: answer only this question, in French, concisely, without starting any work.`,
    history.length > 0 ? `Earlier in this side thread:\n\n${history}` : '',
    `Question: ${question}`,
  ]
    .filter(part => part.length > 0)
    .join('\n\n')
}

/** One topic section of a reply: the marker's id, the heading's title, its markdown body. */
export type Section = { id: string; title: string; body: string }

/** A reply block cut at its topic markers: the text before the first one, then each section. */
export type Parsed = { intro: string; sections: Section[] }

const INSTRUCTION = `# Topic sections (topic-quotes mod)
When a reply covers two or more distinct topics (separate questions, a recap, next steps), open each topic with a marker line followed by a level-2 heading, then the topic's content:

<!-- topic: short-kebab-id -->
## Short title

- One marker per topic, in order of importance. A single-topic reply has no marker.
- Reuse the same id when a topic from an earlier reply comes back; use a new id for a new topic.
- Keep titles short (2–6 words): the person quotes them to answer a topic.`

const MARKER = /^<!--\s*topic:\s*([a-z0-9-]+)\s*-->\s*$/

/** Cuts a reply block at its `<!-- topic: id -->` markers; the heading after a marker gives the title. */
export const parse = (text: string): Parsed => {
  const lines = text.split('\n')
  const intro: string[] = []
  const sections: Section[] = []

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? ''
    const match = MARKER.exec(line)
    const id = match?.[1]

    if (id !== undefined) {
      const title = /^#{1,6}\s+(.+)$/.exec(lines[i + 1] ?? '')?.[1]?.trim()
      sections.push({ id, title: title ?? id, body: '' })

      if (title !== undefined) {
        i += 1
      }

      continue
    }

    const current = sections.at(-1)

    if (current) {
      current.body += `${line}\n`
    } else {
      intro.push(line)
    }
  }

  return { intro: intro.join('\n').trim(), sections }
}

/** The text a click puts in the prompt: the title quoted, separated from a draft already there. */
export const quoteFor = (title: string, draft: string): string => {
  const quote = `> **${title}**\n`

  if (draft.length === 0) {
    return quote
  }

  return `${draft.endsWith('\n') ? '\n' : '\n\n'}${quote}`
}

/** The state with `message` appended to the thread of `title`. */
const withMessage = (state: SideState, title: string, message: SideMessage): SideState => ({
  ...state,
  threads: { ...state.threads, [title]: [...(state.threads[title] ?? []), message] },
})

export const register: Register = on => {
  on('turn.complete', async ($, e, next) => {
    const result = await next(e)

    if (e.agentId === undefined) {
      await update($, colors, assigned => assignColors(result.text, assigned))
    }

    return result
  })

  on('prompt.compose', async ($, e, next) => {
    const result = await next(e)

    return {
      sections: [...result.sections, { id: 'topic-quotes:instruction', text: INSTRUCTION, scope: 'session' }],
    }
  })

  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    if (e.props.isSummary) {
      return next(e)
    }

    const { intro, sections } = parse(e.props.text)

    if (sections.length === 0) {
      return next(e)
    }

    const { Box, Button, Markdown } = $.ui.resolve(e)
    const assigned = await read($, colors)
    // Terminals drop the alpha and paint a tint opaque, which hides the text: there, a rounded frame in the hue alone.
    const isTinted = e.surface !== 'terminal'
    const frameOf = (id: string) => {
      const hue = colorFor(id, assigned)

      return isTinted
        ? { borderStyle: 'round', borderColor: `${hue}${TINT_ALPHA}`, backgroundColor: `${hue}${TINT_ALPHA}` }
        : { borderStyle: 'round', borderColor: hue }
    }

    const quote = async (title: string): Promise<void> => {
      const box = await $.prompt.read()
      const filled = await $.prompt.fill({ text: quoteFor(title, box.text), mode: 'append' })

      if (!filled.isFilled) {
        $.ui.toast(`Citation non insérée (${filled.refusal ?? 'raison inconnue'})`)
      }
    }

    const openSide = async (title: string): Promise<void> => {
      await update($, side, s => ({ ...s, current: title, threads: { ...s.threads, [title]: s.threads[title] ?? [] } }))
      const opened = await $.ui.open({ id: PANE, title: `Annexe : ${title}`, focus: true })

      if (!opened.isPlaced) {
        $.ui.toast('Annexe prête, mais la fenêtre est trop étroite pour l’afficher')
      }
    }

    return (
      <Box flexDirection="column" gap={1}>
        {intro.length > 0 ? <Markdown text={intro} /> : null}
        {sections.map((section, index) => (
          <Box
            key={`${section.id}-${index}`}
            flexDirection="column"
            paddingX={1}
            {...frameOf(section.id)}
          >
            <Box flexDirection="row" justifyContent="space-between" alignItems="center" gap={1}>
              <Markdown text={`## ${section.title}`} />
              <Box flexDirection="column" alignItems="flex-end" gap="xs">
                <Button key={`quote-${section.id}-${index}`} label="Citer" dimColor onPress={() => quote(section.title)} />
                <Button key={`side-${section.id}-${index}`} label="Annexe" dimColor onPress={() => openSide(section.title)} />
              </Box>
            </Box>
            <Markdown text={section.body.trim()} />
          </Box>
        ))}
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Input, Markdown, Text } = $.ui.resolve(e)
    const state = await read($, side)
    const title = state.current

    if (title === null) {
      return <Text dimColor>Clique sur « Annexe » à côté d’un sujet.</Text>
    }

    const thread = state.threads[title] ?? []

    const ask = async (value: string): Promise<void> => {
      const question = value.trim()

      if (question.length === 0 || state.isWaiting) {
        return
      }

      const before = (await read($, side)).threads[title] ?? []
      await update($, side, s => ({ ...withMessage(s, title, { role: 'user', text: question }), isWaiting: true }))

      let answer: string

      try {
        const reply = await $.model.fork({ prompt: sidePrompt(title, before, question) })
        answer = reply.isAnswered ? reply.text : `*Pas de réponse (${reply.reason}). Réessaie quand Claude a fini son tour.*`
      } catch (error) {
        $.ui.log(`topic-quotes: side question failed: ${String(error)}`)
        answer = '*Erreur pendant la question annexe, voir le log.*'
      }

      await update($, side, s => ({ ...withMessage(s, title, { role: 'claude', text: answer }), isWaiting: false }))
    }

    return (
      <Box flexDirection="column" gap={1}>
        {thread.map(m =>
          m.role === 'user' ? <Text bold>Toi : {m.text}</Text> : <Markdown text={m.text} />,
        )}
        {state.isWaiting ? <Text dimColor>Claude réfléchit…</Text> : null}
        <Input key="ask" value="" placeholder="Ta question sur ce sujet…" submitLabel="envoyer" autoFocus onSubmit={value => ask(value)} />
      </Box>
    )
  })
}
