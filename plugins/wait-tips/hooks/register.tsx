import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, Timer } from 'claude-code'

const ROTATE_MS = 15_000

const index = atom({ plugin: 'wait-tips', key: 'index' } as const, 0)
const userTips = atom({ plugin: 'wait-tips', key: 'userTips' } as const, [])
const learnedTips = atom({ plugin: 'wait-tips', key: 'learnedTips' } as const, [])

// Only facts verified for this setup (desktop app Code tab + installed plugins).
const BASE_TIPS: readonly string[] = [
  '`/permissions` dans la zone de message ouvre le choix du permission mode.',
  'Split view : glisse une session depuis la sidebar, ou clic droit → Open in → Split view.',
  '`/code-review` relit ton diff courant ; ajoute `--fix` pour appliquer les corrections.',
  '`/simplify` nettoie le code modifié (qualité, pas chasse aux bugs).',
  '`/fewer-permission-prompts` scanne tes sessions et propose une allowlist : moins de demandes d’autorisation.',
  '`/loop 5m <commande>` relance une commande toutes les 5 min.',
  '`/schedule` crée une tâche cloud planifiée (cron, ou une seule fois à une heure donnée).',
  '`/ship` : commit, push, PR, puis suivi de la PR jusqu’au merge.',
  'Tous tes artifacts sont dans la galerie claude.ai/code/artifacts.',
  '`/fast` active le fast mode : réponses plus rapides.',
  'Dis « souviens-toi que… » : je le garde en mémoire pour les prochaines sessions.',
  '`/tip add <texte>` ajoute ton propre tip. `/tip learn` en tire de tes conversations.',
]

const HELP =
  'Usage : `/tip add <texte>` · `/tip list` · `/tip rm <n>` · `/tip learn` · `/tip forget`'

// Limits for /tip learn: keep the scan fast and the model prompt small.
const LEARN_SESSIONS = 30
const LEARN_TAIL_BYTES = 512 * 1024
const LEARN_MAX_PROMPTS = 300
const LEARN_PROMPT_CHARS = 400
const LEARN_MAX_TIPS = 12

const LEARN_SYSTEM = `Tu reçois les messages qu'une personne a tapés dans Claude Code au fil de ses sessions récentes, du plus récent au plus ancien, séparés par "---".
Repère ce qui revient : mêmes questions, mêmes consignes répétées, mêmes manipulations.
Pour chaque motif, écris un tip court (110 caractères max) en français, qui lui fera gagner du temps la prochaine fois : une formulation à réutiliser, une habitude à prendre, ou le rappel d'une réponse qu'elle redemande souvent.
Règles :
- Garde les termes techniques en anglais (reward, loss, commit, prompt…).
- Ne cite une commande, un raccourci ou un outil que s'il apparaît dans les messages. N'invente rien.
- Entre 6 et ${LEARN_MAX_TIPS} tips, sans doublon, sans numérotation.`

const LEARN_SCHEMA = {
  type: 'object',
  properties: { tips: { type: 'array', items: { type: 'string' } } },
  required: ['tips'],
  additionalProperties: false,
}

function parentDir(path: string): string {
  return path.slice(0, path.lastIndexOf('/'))
}

/** Text the person typed in one transcript line, or null for tool results, meta rows and injected tags. */
function typedPrompt(line: string): string | null {
  let row: unknown
  try {
    row = JSON.parse(line)
  } catch {
    // A tail read starts mid-line: that first fragment is expected to fail.
    return null
  }
  if (typeof row !== 'object' || row === null) return null
  const r = row as { type?: unknown; isMeta?: unknown; message?: { content?: unknown } }
  if (r.type !== 'user' || r.isMeta === true) return null
  const content = r.message?.content
  const text =
    typeof content === 'string'
      ? content
      : Array.isArray(content)
        ? content
            .filter((b): b is { type: 'text'; text: string } => b?.type === 'text' && typeof b.text === 'string')
            .map(b => b.text)
            .join('\n')
        : ''
  const trimmed = text.trim()
  if (trimmed.length < 12 || trimmed.startsWith('<') || trimmed.startsWith('[Request interrupted')) {
    return null
  }
  return trimmed.slice(0, LEARN_PROMPT_CHARS)
}

/** The person's typed prompts from their most recent sessions, newest first. */
async function collectPrompts($: EngineInterface): Promise<string[]> {
  const { transcriptPath } = await $.session.info()
  const projectsDir =
    transcriptPath !== ''
      ? parentDir(parentDir(transcriptPath))
      : `${(await $.env.get('HOME')) ?? ''}/.claude/projects`

  const files: { path: string; size: number; mtimeMs: number }[] = []
  for (const project of await $.fs.list(projectsDir)) {
    if (project.kind !== 'dir') continue
    const dir = `${projectsDir}/${project.name}`
    for (const entry of await $.fs.list(dir)) {
      if (entry.kind === 'file' && entry.name.endsWith('.jsonl')) {
        files.push({ path: `${dir}/${entry.name}`, size: entry.size, mtimeMs: entry.mtimeMs })
      }
    }
  }
  files.sort((a, b) => b.mtimeMs - a.mtimeMs)

  const prompts: string[] = []
  for (const file of files.slice(0, LEARN_SESSIONS)) {
    const offset = Math.max(0, file.size - LEARN_TAIL_BYTES)
    const text = await $.fs.read(file.path, { offset, length: file.size - offset })
    const found = text.split('\n').map(typedPrompt).filter((p): p is string => p !== null)
    prompts.push(...found.reverse())
    if (prompts.length >= LEARN_MAX_PROMPTS) break
  }
  return prompts.slice(0, LEARN_MAX_PROMPTS)
}

/** Asks the model for tips drawn from the prompts; throws with a readable reason on failure. */
async function learnTips($: EngineInterface, prompts: readonly string[]): Promise<string[]> {
  const reply = await $.model.complete({
    model: 'sonnet',
    system: LEARN_SYSTEM,
    prompt: prompts.join('\n---\n'),
    maxTokens: 2000,
    schema: LEARN_SCHEMA,
  })
  if (!reply.isAnswered) throw new Error(`le modèle n'a pas répondu (${reply.reason})`)
  const parsed: unknown = JSON.parse(reply.text)
  const tips = (parsed as { tips?: unknown }).tips
  if (!Array.isArray(tips)) throw new Error('réponse du modèle sans liste de tips')
  return tips
    .filter((t): t is string => typeof t === 'string' && t.trim() !== '')
    .map(t => t.trim())
    .slice(0, LEARN_MAX_TIPS)
}

async function loadList($: EngineInterface, key: 'userTips' | 'learnedTips'): Promise<string[]> {
  const stored = await $.store.get(key)
  return Array.isArray(stored) ? stored.filter((t): t is string => typeof t === 'string') : []
}

export const register: Register = on => {
  let timer: Timer | undefined

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'tip',
      description: 'Tips affichés pendant que Claude bosse : add, list, rm, learn, forget',
    })
    const mine = await loadList($, 'userTips')
    const learned = await loadList($, 'learnedTips')
    await update($, userTips, () => mine)
    await update($, learnedTips, () => learned)
    const storedIndex = await $.store.get('index')
    if (typeof storedIndex === 'number') {
      await update($, index, () => storedIndex)
    }

    return next(e)
  })

  // Main loop only: subagents start and end turns of their own.
  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      timer?.cancel()
      timer = $.clock.every(ROTATE_MS, () => {
        void update($, index, i => i + 1)
      })
      const advanced = await update($, index, i => i + 1)
      // Persist so the next session continues the rotation instead of replaying the first tips.
      await $.store.set('index', advanced)
    }

    return next(e)
  })

  on('turn.complete', ($, e, next) => {
    if (e.agentId === undefined) {
      timer?.cancel()
      timer = undefined
    }

    return next(e)
  })

  on('command.run', { command: 'tip' }, async ($, e) => {
    const [verb = '', ...rest] = e.args.trim().split(/\s+/)
    const arg = e.args.trim().slice(verb.length).trim()
    const tips = await read($, userTips)

    if (verb === 'add' && arg !== '') {
      const updated = [...tips, arg]
      await update($, userTips, () => updated)
      await $.store.set('userTips', updated)
      return { text: `Tip ajouté (${updated.length} perso).` }
    }

    if (verb === 'list') {
      const learned = await read($, learnedTips)
      const lines = [
        tips.length === 0 ? 'Aucun tip perso.' : tips.map((t, i) => `${i + 1}. ${t}`).join('\n'),
        learned.length === 0 ? 'Aucun tip appris (`/tip learn`).' : `Appris :\n${learned.map(t => `- ${t}`).join('\n')}`,
      ]
      return { text: lines.join('\n\n') }
    }

    if (verb === 'rm' && rest.length === 1) {
      const n = Number(rest[0])
      if (!Number.isInteger(n) || n < 1 || n > tips.length) {
        return { text: `Numéro invalide : choisis entre 1 et ${tips.length}.` }
      }
      const updated = tips.filter((_, i) => i !== n - 1)
      await update($, userTips, () => updated)
      await $.store.set('userTips', updated)
      return { text: `Tip ${n} supprimé.` }
    }

    if (verb === 'learn') {
      $.ui.status('wait-tips : lecture de tes conversations…')
      try {
        const prompts = await collectPrompts($)
        if (prompts.length === 0) return { text: 'Aucun message trouvé dans tes sessions.' }
        const learned = await learnTips($, prompts)
        await update($, learnedTips, () => learned)
        await $.store.set('learnedTips', learned)
        return {
          text: `${learned.length} tips appris sur ${prompts.length} messages :\n${learned.map(t => `- ${t}`).join('\n')}`,
        }
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error)
        return { text: `Échec de /tip learn : ${reason}` }
      } finally {
        $.ui.status(undefined)
      }
    }

    if (verb === 'forget') {
      await update($, learnedTips, () => [])
      await $.store.delete('learnedTips')
      return { text: 'Tips appris effacés.' }
    }

    return { text: HELP }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (!e.props.isWorking || e.props.hasSurvey) {
      return next(e)
    }

    const all = [...BASE_TIPS, ...(await read($, userTips)), ...(await read($, learnedTips))]
    const tip = all[(await read($, index)) % all.length] ?? ''
    const table = $.ui.resolve(e)

    // Phones and VS Code have no Client: they get a still, colored line.
    if ('Client' in table) {
      const { Client } = table
      return <Client key="tip-band" module="./tip-band.tsx" props={{ tip }} />
    }
    const { Text } = table
    return (
      <Text wrap="truncate-end">
        <Text color="claude" weight="bold">=^･ω･^= Tip </Text>
        {tip}
      </Text>
    )
  })
}
