// Lets real models work the desktop, and reads from the desktop whether they did what was asked.
//
//   VITE_OS63_AGENT_MODEL=true pnpm dev
//   AI_GATEWAY_API_KEY=… node scripts/agent-eval/run.mjs --model anthropic/claude-haiku-5.5 --out /tmp/agent-eval
//
// It costs money, so no CI job runs it. `--budget` is the most that all runs into one `--out` may spend, in dollars.
// `--task` takes names from tasks.mjs, `--times` repeats each, `--shots` saves a picture of how each one ended.
import { isDeepStrictEqual } from 'node:util'
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { TASKS } from './tasks.mjs'

const { values: options } = parseArgs({
  options: {
    budget: { default: '5', type: 'string' },
    model: { multiple: true, type: 'string' },
    out: { default: 'agent-eval-results', type: 'string' },
    shots: { default: false, type: 'boolean' },
    task: { multiple: true, type: 'string' },
    times: { default: '1', type: 'string' },
  },
})
const GATEWAY = process.env.AGENT_EVAL_GATEWAY ?? 'https://ai-gateway.vercel.sh/v1'
const DESKTOP = process.env.OS63_URL ?? 'http://localhost:6300/'
const ROOT = resolve(import.meta.dirname, '../..')
const SCREEN = { height: 900, width: 1440 }
const TASK_LIMIT_MS = 240_000
/** What the app's own route allows, so that a run which passes here passes there. */
const MAX_MESSAGES_LENGTH = 100_000
const MAX_OUTPUT_TOKENS = 4096

if (!options.model?.length) throw new Error('Name at least one --model')
const tasks = TASKS.filter(({ id }) => !options.task || options.task.includes(id))
if (!tasks.length)
  throw new Error(`There is no such task. There are: ${TASKS.map(({ id }) => id).join(', ')}`)
mkdirSync(options.out, { recursive: true })
const callsFile = join(options.out, 'calls.jsonl')
const readLines = file =>
  existsSync(file)
    ? readFileSync(file, 'utf8')
        .trim()
        .split('\n')
        .filter(Boolean)
        .map(line => JSON.parse(line))
    : []

let spent = readLines(callsFile).reduce((sum, { cost }) => sum + cost, 0)
const budget = Number(options.budget)

const catalog = await fetch(`${GATEWAY}/models`).then(response => response.json())
const pricing = new Map(catalog.data.map(({ id, pricing: prices }) => [id, prices]))
for (const model of options.model)
  if (!pricing.has(model)) throw new Error(`The gateway has no ${model}`)

function getCost(model, usage) {
  if (Number(usage.cost) > 0) return Number(usage.cost)
  const prices = pricing.get(model)
  const cached = usage.prompt_tokens_details?.cached_tokens ?? 0
  const written =
    usage.cache_creation_input_tokens ?? usage.prompt_tokens_details?.cache_write_tokens ?? 0
  const price = (name, otherwise) => Number(prices[name] ?? prices[otherwise])
  return (
    (usage.prompt_tokens - cached - written) * price('input') +
    cached * price('input_cache_read', 'input') +
    written * price('input_cache_write', 'input') +
    usage.completion_tokens * price('output')
  )
}

/** Stands in for the app's chat route, with the model of this run. */
async function answerCall(route, model, run) {
  const { messages, tools } = JSON.parse(route.request().postData())
  if (JSON.stringify([messages, tools]).length > MAX_MESSAGES_LENGTH) {
    run.problems.push('the conversation is too long for the route')
    return route.fulfill({ json: {}, status: 413 })
  }
  if (spent >= budget) {
    run.problems.push('the budget is spent')
    return route.fulfill({ json: {}, status: 402 })
  }
  let startedAt = Date.now()
  const askGateway = () =>
    fetch(`${GATEWAY}/chat/completions`, {
      body: JSON.stringify({
        max_completion_tokens: MAX_OUTPUT_TOKENS,
        messages,
        model,
        providerOptions: { gateway: { caching: 'auto' } },
        tools,
      }),
      headers: {
        // Where a proxy adds the key, it replaces this.
        Authorization: `Bearer ${process.env.AI_GATEWAY_API_KEY ?? 'set-by-the-proxy'}`,
        'Content-Type': 'application/json',
      },
      method: 'POST',
    })
  let response = await askGateway()
  // The gateway's own limit says nothing about the model, so the wait is not counted.
  for (let tries = 0; response.status === 429 && tries < 8; tries += 1) {
    const waitMs = 15_000
    await new Promise(done => setTimeout(done, waitMs))
    run.waitedMs += waitMs
    startedAt = Date.now()
    response = await askGateway()
  }
  const text = await response.text()
  if (!response.ok) {
    run.problems.push(`the gateway said ${response.status}: ${text.slice(0, 200)}`)
    return route.fulfill({ body: text, status: response.status })
  }
  const body = JSON.parse(text)
  const cost = getCost(model, body.usage)
  spent += cost
  run.calls += 1
  run.cost += cost
  run.thinkingMs += Date.now() - startedAt
  run.messages = [...messages, body.choices[0].message]
  appendFileSync(
    callsFile,
    `${JSON.stringify({ cost, model, task: run.task, usage: body.usage })}\n`
  )
  return route.fulfill({ json: body })
}

/** Runs in the page. What the shell and the app keep, without going through what the agent can see. */
async function readDesktop({ root, screen }) {
  const shell = `/@fs${root}/packages/os63/src`
  const [
    { useNotesStore },
    { getNoteText },
    { usePersonalizationStore },
    { useMadeWidgetsStore },
    items,
  ] = await Promise.all([
    import(`${shell}/stores/notes-store.ts`),
    import(`${shell}/stores/note-doc.ts`),
    import('/src/stores/personalization-store.ts'),
    import('/src/stores/made-widgets-store.ts'),
    import(`${shell}/stores/desktop-items-store.ts`),
  ])
  const { primary, osSystem } = usePersonalizationStore.getState()
  const { specs } = useMadeWidgetsStore.getState()
  const onDesktop = new Set(
    [...items.useDesktopItemsStore.getState().items.values()].map(({ widgetId }) => widgetId)
  )
  const { useWindowManager } = await import(`${shell}/windowing/index.ts`)
  const { getVfsFolderByPath } = await import('/src/services/vfs.ts')
  return {
    folders: (getVfsFolderByPath('/Documents')?.children ?? []).map(({ name }) => name),
    isDark: document.documentElement.classList.contains('dark'),
    notes: useNotesStore
      .getState()
      .notes.filter(({ deletedAt }) => !deletedAt)
      .map(({ doc, id }) => ({ id, text: getNoteText(doc).trim() }))
      // The list shows them by date, so their place in the store says nothing.
      .sort((a, b) => a.id.localeCompare(b.id)),
    screen,
    settings: { osSystem, primary },
    widgets: Object.entries(specs)
      .filter(([id]) => onDesktop.has(id))
      .map(([id, spec]) => ({ id, ...spec })),
    windows: Object.fromEntries(
      [...useWindowManager.getState().windows.values()].map(({ appId, position, size, state }) => {
        return [appId, { ...position, ...size, state }]
      })
    ),
  }
}

async function runTask(browser, model, task) {
  const run = {
    calls: 0,
    cost: 0,
    messages: [],
    model,
    problems: [],
    task: task.id,
    thinkingMs: 0,
    waitedMs: 0,
  }
  const context = await browser.newContext({
    colorScheme: 'light',
    locale: 'en-US',
    viewport: SCREEN,
  })
  const page = await context.newPage()
  page.on('pageerror', error => run.problems.push(`page error: ${error.message}`))
  // Kept out of a test: the weather is another service's.
  await page.route('**/api.open-meteo.com/**', route => route.abort())
  await page.route('**/api/chat/completions', route =>
    answerCall(route, model, run).catch(error => {
      run.problems.push(String(error))
      return route.abort()
    })
  )
  await page.addInitScript(notes => {
    localStorage.setItem('theme', 'light')
    if (notes) localStorage.setItem('os63-notes-v1', JSON.stringify(notes))
  }, task.notes)
  const read = () => page.evaluate(readDesktop, { root: ROOT, screen: SCREEN })
  const getStatus = () =>
    page.locator('[data-agent-status]').first().getAttribute('data-agent-status')
  const asked = []
  let before
  const startedAt = Date.now()
  try {
    await page.goto(DESKTOP)
    await page.locator('[data-agent-status]').first().waitFor()
    if (task.system) {
      await page.evaluate(async system => {
        const store = await import('/src/stores/personalization-store.ts')
        store.usePersonalizationStore.getState().setOSSystem(system)
      }, task.system)
      await page.waitForTimeout(1200)
    }
    if (task.folder) {
      await page.evaluate(async name => {
        const { createVfsFolder, renameVfsItem } = await import('/src/services/vfs.ts')
        renameVfsItem(createVfsFolder('documents').id, name)
      }, task.folder)
    }
    for (const name of task.open ?? []) {
      await page.locator(`[data-slot="os-launcher-item"][aria-label^="${name}"]`).first().click()
      await page.waitForTimeout(900)
    }
    await page.waitForTimeout(800)
    before = await read()
    await page.locator('[data-agent-status]').first().click()
    await page.getByRole('textbox', { name: 'Ask OS63' }).fill(task.request)
    await page.keyboard.press('Enter')
    await page.waitForTimeout(600)
    let status = await getStatus()
    while (
      !['done', 'failed', 'stopped'].includes(status) &&
      Date.now() - startedAt - run.waitedMs < TASK_LIMIT_MS
    ) {
      if (status === 'asking') {
        await page.waitForTimeout(400)
        asked.push(await page.locator('[data-slot="agent-panel"]').innerText())
        await page.getByRole('button', { exact: true, name: task.answer ?? 'Deny' }).click()
      }
      await page.waitForTimeout(150)
      status = await getStatus()
    }
    await page.waitForTimeout(700)
    const answer = String(run.messages.at(-1)?.content ?? '')
    run.answer = answer
    run.asked = asked
    if (status !== 'done') run.problems.push(`it ended as ${status}`)
    run.problems.push(...task.check({ after: await read(), answer, asked, before }))
  } catch (error) {
    run.problems.push(String(error))
  }
  run.seconds = Math.round((Date.now() - startedAt - run.waitedMs) / 1000)
  if (options.shots) {
    await page.screenshot({
      path: join(options.out, `${model.replaceAll('/', '-')}-${task.id}.png`),
    })
  }
  if (before) {
    const putBack = page.getByRole('button', { name: 'Put it back' })
    if (await putBack.isVisible()) await putBack.click()
    const first = before
    let last
    // Windows close with an animation, which takes longer on a busy machine.
    for (let tries = 0; tries < 12; tries += 1) {
      await page.waitForTimeout(500)
      last = await read()
      if (isDeepStrictEqual(first, last)) break
    }
    for (const key of Object.keys(first)) {
      if (!isDeepStrictEqual(first[key], last[key])) {
        run.problems.push(`${key} not put back: ${JSON.stringify(last[key]).slice(0, 200)}`)
      }
    }
  }
  await context.close()
  return run
}

const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM })
const runs = []
await Promise.all(
  options.model.map(async model => {
    for (let time = 0; time < Number(options.times); time += 1) {
      for (const task of tasks) {
        if (spent >= budget) return
        const run = await runTask(browser, model, task)
        runs.push(run)
        appendFileSync(join(options.out, 'runs.jsonl'), `${JSON.stringify(run)}\n`)
        const { calls, cost, problems, seconds } = run
        console.log(
          `${problems.length ? '✗' : '✓'} ${model} ${task.id}: ${calls} calls, ${seconds}s, $${cost.toFixed(4)}${problems.length ? `, ${problems.join('; ')}` : ''}`
        )
      }
    }
  })
)
await browser.close()

const summary = options.model.map(model => {
  const own = runs.filter(run => run.model === model)
  const total = key => own.reduce((sum, run) => sum + run[key], 0)
  return {
    model,
    passed: `${own.filter(({ problems }) => !problems.length).length}/${own.length}`,
    callsPerTask: (total('calls') / own.length).toFixed(1),
    secondsPerTask: (total('seconds') / own.length).toFixed(0),
    secondsPerCall: (total('thinkingMs') / 1000 / Math.max(1, total('calls'))).toFixed(1),
    dollarsPerTask: (total('cost') / own.length).toFixed(4),
  }
})
console.table(summary)
writeFileSync(join(options.out, 'summary.json'), JSON.stringify(summary, null, 2))
console.log(`Spent $${spent.toFixed(3)} of $${budget}`)
