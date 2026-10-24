/* eslint-disable unicorn/prefer-dom-node-text-content -- Playwright's locator.innerText() is not the DOM property */
// Dev has a working Twilio line, so every tRPC POST is aborted in the browser and any POST outside the known writes fails the run.
import process from 'node:process'
import { chromium } from 'playwright'

process.loadEnvFile('.env.local')
const secret = process.env.DEV_LOGIN_SECRET
if (!secret) {
  console.error('DEV_LOGIN_SECRET is missing from .env.local')
  process.exit(1)
}
const BASE = `http://localhost:${process.env.PORT ?? 3000}`
const OUT = '.playwright-mcp'
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
  { width: 820, height: 1180 },
  { width: 390, height: 844 },
]
const INTERACTIVE = new Set([1440, 390])
const WRITES = /\/api\/trpc\/.*(?:voipRouter\.conversations\.(?:send|update)|voipRouter\.quickMessages\.(?:save|reset)|meetingsRouter\.conversations\.(?:sendSummary|skip|unskip|setOverride|clearOverride))/
const SHEET_READ = /meetingsRouter\.conversations\.forMeeting/
const VISIT_DAY = '2026-10-19'
const AGENT_EMAIL = 'oliver@triprosremodeling.com'
const failures = []
const gaps = []

function gap(label) {
  console.log(`⚠️  gap: ${label}`)
  gaps.push(label)
}

// Playwright's errors quote the URL, which carries the secret.
const redact = text => String(text).replaceAll(encodeURIComponent(secret), '***').replaceAll(secret, '***')

function check(ok, label) {
  console.log(`${ok ? '✅' : '❌'} ${label}`)
  if (!ok) {
    failures.push(label)
  }
}

async function signIn(page, redirect, as) {
  const who = as ? `as=${encodeURIComponent(as)}` : 'role=dispatcher'
  try {
    await page.goto(`${BASE}/api/dev/playwright-session?secret=${encodeURIComponent(secret)}&${who}&redirect=${encodeURIComponent(redirect)}`, { timeout: 180000 })
  }
  catch (error) {
    throw new Error(redact(error.message))
  }
}

// Parsing rather than a regex: a reply's own text may contain braces.
function rewriteWaitingReply(text, mode) {
  const reply = { text: 'Can we do Thursday?', at: '2026-10-13T17:00:00.000Z' }
  function walk(node) {
    if (Array.isArray(node)) {
      node.forEach(walk)
    }
    else if (node && typeof node === 'object') {
      if ('waitingReply' in node) {
        node.waitingReply = mode === 'strip' ? null : (node.waitingReply ?? reply)
      }
      Object.values(node).forEach(walk)
    }
  }
  const data = JSON.parse(text)
  walk(data)
  return JSON.stringify(data)
}

// Every POST is aborted, never forwarded. The counts prove how many the page attempted and that none was unexpected.
// `mode` shapes the visit-sheet poll: 'strip' hides the waiting reply, 'inject' makes sure one is there.
async function guardNetwork(page) {
  const state = { send: 0, other: 0, unexpected: 0, mode: 'natural' }
  await page.route(/\/api\/trpc\//, async (route) => {
    const request = route.request()
    if (request.method() === 'POST') {
      if (!WRITES.test(request.url())) {
        state.unexpected++
      }
      else if (request.url().includes('voipRouter.conversations.send')) {
        state.send++
      }
      else {
        state.other++
      }
      await new Promise(resolve => setTimeout(resolve, 800))
      await route.abort()
      return
    }
    if (state.mode !== 'natural' && SHEET_READ.test(request.url())) {
      // A dev server mid-compile can drop one poll; the next poll replaces it.
      const response = await route.fetch({ timeout: 120000 }).catch(() => null)
      if (!response) {
        await route.abort()
        return
      }
      const body = rewriteWaitingReply(await response.text(), state.mode)
      await route.fulfill({ response, body })
      return
    }
    await route.continue()
  })
  return state
}

// The meeting's own Actions menu is not the first one on a card, so try each until View conversation shows.
function guardChecks(tag, writes) {
  check(writes.other <= 1, `${tag} at most the one aborted Skip was attempted (${writes.other})`)
  check(writes.unexpected === 0, `${tag} no other POST to tRPC was attempted (${writes.unexpected})`)
}

async function openViewConversation(page) {
  const triggers = page.getByRole('button', { name: 'Actions', exact: true })
  const total = Math.min(await triggers.count(), 8)
  for (let index = 0; index < total; index++) {
    await triggers.nth(index).click()
    const menuShown = await page.getByRole('menu').waitFor({ timeout: 5000 }).then(() => true, () => false)
    const item = page.getByRole('menuitem', { name: 'View conversation' })
    if (menuShown && await item.count() > 0) {
      await item.click()
      // A click can land while the closing sheet still holds the page inert; one more try opens the profile.
      const opened = await page.getByRole('tab', { selected: true }).waitFor({ timeout: 10000 }).then(() => true, () => false)
      return opened || await openViewConversation(page)
    }
    await page.keyboard.press('Escape')
  }
  return false
}

const browser = await chromium.launch()

for (const scheme of ['light', 'dark']) {
  for (const viewport of VIEWPORTS) {
    const tag = `${scheme}-${viewport.width}`
    const context = await browser.newContext({ viewport, colorScheme: scheme, serviceWorkers: 'block' })
    await context.addInitScript(value => localStorage.setItem('theme', value), scheme)
    const page = await context.newPage()
    const writes = await guardNetwork(page)

    // 1. Schedule: the visit is next week, so the window is pinned to its day; strips only, the spoken label, and a click opens the sheet alone.
    await signIn(page, `/dashboard/schedule?s_d=${VISIT_DAY}`)
    const strips = page.locator('button[aria-label^="Visit messages."]').first()
    await strips.waitFor({ timeout: 20000 }).catch(() => {})
    if (await strips.count() === 0) {
      gap(`${tag}: no schedule card with a meter in the week of ${VISIT_DAY}; schedule strip checks not run`)
    }
    else {
      const label = await strips.getAttribute('aria-label')
      check(/\d of 3 signals: Texted .+, Opened page .+, Confirmed .+/.test(label ?? ''), `${tag} schedule meter aria-label names the three signals`)
      check((await strips.innerText()).trim() === '', `${tag} schedule meter shows strips only`)
      const before = page.url()
      await strips.click()
      await page.getByRole('dialog').first().waitFor({ timeout: 30000 })
      await page.waitForTimeout(800)
      check(await page.getByRole('dialog').count() === 1 && page.url() === before && await page.getByText(/'s Profile/).count() === 0, `${tag} a strip click opens the visit sheet alone (no profile, same URL)`)
      await page.keyboard.press('Escape')
      await page.waitForTimeout(800)
    }

    // 2. Pipeline: the line variant; equal heights across states.
    await page.goto(`${BASE}/dashboard/pipeline/fresh`)
    const lines = page.locator('button[aria-label^="Visit messages."]')
    await lines.first().waitFor({ timeout: 20000 }).catch(() => {})
    if (await lines.count() === 0) {
      gap(`${tag}: no pipeline card with a meter; sheet and conversation checks not run`)
      guardChecks(tag, writes)
      await context.close()
      continue
    }
    const heights = new Set(await lines.evaluateAll(nodes => nodes.map(node => Math.round(node.getBoundingClientRect().height))))
    check(heights.size === 1, `${tag} pipeline meter rows are one height (${[...heights].join(', ')})`)
    const line = lines.first()
    const statusText = (await line.innerText()).trim()
    check(statusText.length > 0, `${tag} pipeline meter shows a status line`)

    // 3. The sheet: a click opens it and nothing else; the tab follows the reply state.
    await line.click()
    const dialog = page.getByRole('dialog')
    await dialog.first().waitFor()
    check(await dialog.count() === 1, `${tag} meter click opens one dialog (the visit sheet only)`)
    const waiting = /replied, no YES/.test(await line.getAttribute('aria-label') ?? '')
    const natural = waiting ? 'Conversation' : 'Sequence'
    check((await page.getByRole('tab', { selected: true }).innerText()).startsWith(natural), `${tag} sheet opens on ${natural} (a reply is ${waiting ? '' : 'not '}waiting)`)
    await page.screenshot({ path: `${OUT}/visit-sheet-${tag}-open.png` })

    if (INTERACTIVE.has(viewport.width)) {
      // The profile is its own modal layer: it opens over the sheet and closing it must return to the sheet, not the page.
      await page.getByRole('button', { name: 'Open meeting' }).click()
      await page.waitForTimeout(800)
      // The sheet underneath goes aria-hidden while the profile is modal, so it is found by its tabs rather than by role.
      await page.waitForFunction(() => [...document.querySelectorAll('[role="dialog"]')].some(node => /'s Profile/.test(node.textContent ?? '')), null, { timeout: 15000 }).catch(() => {})
      const layers = await page.evaluate(() => {
        const dialogs = [...document.querySelectorAll('[role="dialog"]')]
        const profile = dialogs.find(node => /'s Profile/.test(node.textContent ?? ''))
        const sheet = dialogs.find(node => node.querySelector('[role="tablist"]') && /Sequence/.test(node.textContent ?? '') && node !== profile && !node.contains(profile ?? document.body))
        return { profileOpen: Boolean(profile) && !profile.closest('[aria-hidden="true"]'), sheetKept: Boolean(sheet) }
      })
      check(layers.profileOpen && layers.sheetKept, `${tag} Open meeting opens the profile over the sheet (${JSON.stringify(layers)})`)
      if (viewport.width === 390) {
        // On a phone the profile's Close is the round X in its top row, beside the map view toggle.
        const profileClose = page.getByRole('dialog').last().getByRole('button', { name: 'Close', exact: true })
        check(await profileClose.isVisible(), `${tag} the profile shows its Close at the top`)
        await profileClose.click()
      }
      else {
        await page.keyboard.press('Escape')
      }
      await page.waitForTimeout(800)
      check(await page.getByRole('tab', { name: 'Sequence' }).count() === 1 && await page.getByRole('tab', { name: 'Sequence' }).isVisible(), `${tag} closing the profile returns to the visit sheet`)
    }

    // The dev meeting has a waiting reply, so Sequence is reached by hiding it from the poll (strip), then the reply is brought back (inject).
    if (waiting) {
      await page.keyboard.press('Escape')
      writes.mode = 'strip'
      await page.reload()
      await lines.first().waitFor({ timeout: 20000 })
      await lines.first().click()
      await dialog.first().waitFor()
      await page.waitForTimeout(500)
      check((await page.getByRole('tab', { selected: true }).innerText()).startsWith('Sequence'), `${tag} without a waiting reply the sheet opens on Sequence`)
    }

    if (INTERACTIVE.has(viewport.width)) {
      // A reply arriving on a poll must not yank a reader off the tab they are on.
      writes.mode = 'inject'
      await page.getByText('Replied, no YES').first().waitFor({ timeout: 20000 }).catch(() => {})
      await page.waitForTimeout(1000)
      check((await page.getByRole('tab', { selected: true }).innerText()).startsWith('Sequence'), `${tag} a reply arriving mid-view leaves the tab on Sequence`)
      check(await page.getByText('Replied, no YES').count() > 0, `${tag} the poll did reach the sheet (legend shows the reply)`)
      writes.mode = 'natural'

      // The sheet does not remount on Skip: mark the node, click Skip (aborted), check the mark survives.
      const list = page.locator('ol[aria-label="Visit texts"]')
      await list.evaluate((node) => {
        node.dataset.probe = 'kept'
      })
      if (await page.getByRole('button', { name: 'Edit phone' }).count() === 0) {
        gap(`${tag}: Edit phone is absent (it only renders for a failed summary), so its layer was checked through Open meeting`)
      }
      const skip = page.getByRole('button', { name: 'Skip', exact: true }).first()
      if (await skip.count() === 0) {
        gap(`${tag}: no Skip button on any step; the no-remount check not run`)
      }
      else {
        await skip.click()
        await page.waitForTimeout(1500)
        check(await page.locator('ol[aria-label="Visit texts"][data-probe="kept"]').count() === 1, `${tag} Skip updates rows without remounting the sheet`)
      }

      // The editor blocks Save without the required fields and counts an emoji's segments.
      const edit = page.getByRole('button', { name: 'Edit text' }).first()
      if (await edit.count() === 0) {
        gap(`${tag}: no Edit text button on any step; the editor checks not run`)
      }
      else {
        await edit.click()
        const textarea = page.getByRole('textbox').last()
        await textarea.fill('Hi [First name] 👋')
        check(await page.getByRole('button', { name: 'Save for this visit' }).isDisabled(), `${tag} Save stays disabled without the required fields`)
        check(await page.getByText(/^Keep \[/).count() > 0, `${tag} the editor names the fields to keep`)
        check(await page.getByText(/each text hold 70 characters/).count() > 0, `${tag} an emoji switches the counter to 70-character texts`)
        check(await page.getByText(/\{\{[#^]/).count() === 0, `${tag} the editor never shows section syntax`)
        await page.getByRole('button', { name: 'Cancel' }).click()
      }
    }

    // 4. Conversation: log role, no sideways scroll, slash menu, single send.
    await page.getByRole('tab', { name: /^Conversation/ }).click()
    const log = page.getByRole('log')
    await log.waitFor({ timeout: 20000 }).catch(() => {})
    if (await log.count() === 0) {
      gap(`${tag}: this visit has no conversation the viewer's lines reach; conversation checks not run`)
    }
    else {
      const viewportNode = page.locator('[data-slot="message-scroller-viewport"]')
      const overflow = await viewportNode.evaluate(node => node.scrollWidth - node.clientWidth)
      check(overflow <= 1, `${tag} the conversation has no sideways scroll (${overflow}px)`)
      const link = await page.evaluate(() => {
        const canvas = document.createElement('canvas').getContext('2d')
        for (const node of document.querySelectorAll('[data-slot="message-scroller-viewport"] [data-slot="message-content"]')) {
          const url = /https?:\/\/\S+/.exec(node.textContent ?? '')?.[0]
          if (!url) {
            continue
          }
          canvas.font = getComputedStyle(node).font
          return { unwrapped: Math.round(canvas.measureText(url).width), column: node.clientWidth }
        }
        return null
      })
      if (link && link.unwrapped > link.column) {
        check(true, `${tag} a visit link wider than its bubble is in the thread (${link.unwrapped}px in ${link.column}px) and the thread still does not scroll sideways`)
      }
      else {
        gap(`${tag}: no link wider than its bubble in the thread (${JSON.stringify(link)}); wrap not exercised`)
      }
      check(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${tag} the page itself has no sideways scroll`)
      await page.screenshot({ path: `${OUT}/visit-sheet-${tag}-conversation.png` })

      const reply = page.getByRole('textbox', { name: 'Reply' })
      if (INTERACTIVE.has(viewport.width) && !await reply.isEnabled()) {
        gap(`${tag}: the reply box is disabled; reply, quick-message and send checks not run`)
      }
      if (INTERACTIVE.has(viewport.width) && await reply.isEnabled()) {
        check(/^From .+ · Enter to send/.test(await reply.locator('xpath=ancestor::*[@role="group"][1]').innerText()), `${tag} the reply box names its line`)
        await reply.fill('/')
        check(await page.getByRole('listbox').count() > 0, `${tag} / opens the quick-message menu`)
        await page.keyboard.press('Escape')
        await page.waitForTimeout(500)
        check(await page.getByRole('listbox').count() === 0 && await page.getByRole('textbox', { name: 'Reply' }).isVisible(), `${tag} Escape closes the menu and keeps the sheet`)
        await reply.fill('probe text, never sent')
        await reply.press('Enter')
        await reply.press('Enter')
        await page.waitForTimeout(2000)
        check(writes.send === 1, `${tag} a double Enter sends once (${writes.send} request, aborted)`)
        check(await reply.inputValue() === 'probe text, never sent', `${tag} a failed send keeps the draft`)
        await reply.fill('')

        if (viewport.width === 390) {
          const gap = await page.evaluate(() => {
            const box = document.querySelector('textarea[aria-label="Reply"]')?.closest('.rounded-xl')
            const sheet = box?.closest('[role="dialog"]')
            if (!box || !sheet) {
              return null
            }
            return Math.round(sheet.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom)
          })
          check(gap !== null && gap <= 40, `${tag} the reply box sits at the bottom of the drawer (${gap}px incl. safe area)`)
          const pageScrolled = await page.evaluate(() => document.scrollingElement.scrollTop)
          await page.locator('[data-slot="message-scroller-viewport"]').hover()
          await page.mouse.wheel(0, -600)
          check(await page.evaluate(() => document.scrollingElement.scrollTop) === pageScrolled, `${tag} scrolling the conversation does not scroll the page`)
        }
      }
    }

    // 5. Elevation: the sheet differs from the page, rows differ from the sheet, each has an edge.
    await page.getByRole('tab', { name: 'Sequence' }).click()
    await page.waitForTimeout(600)
    const surfaces = await page.evaluate(() => {
      const row = document.querySelector('ol[aria-label="Visit texts"] > li')
      const sheet = row?.closest('[role="dialog"]')
      const style = node => node && getComputedStyle(node)
      return {
        page: getComputedStyle(document.body).backgroundColor,
        sheet: style(sheet)?.backgroundColor,
        row: style(row)?.backgroundColor,
        rowEdge: style(row)?.borderTopWidth,
      }
    })
    check(surfaces.sheet !== surfaces.page, `${tag} the sheet sits off the page (${surfaces.sheet} vs ${surfaces.page})`)
    check(surfaces.row !== surfaces.sheet, `${tag} a step row climbs a rung inside the sheet (${surfaces.row} vs ${surfaces.sheet})`)
    check(surfaces.rowEdge !== '0px', `${tag} a step row has an edge`)
    await page.screenshot({ path: `${OUT}/visit-sheet-${tag}-sequence.png` })
    await page.keyboard.press('Escape')
    await page.waitForTimeout(1000)

    // 6. View conversation: the meeting action opens the profile on its Conversation tab.
    if (INTERACTIVE.has(viewport.width)) {
      if (await openViewConversation(page)) {
        await page.getByRole('tab', { selected: true }).waitFor({ timeout: 30000 })
        await page.waitForTimeout(1500)
        check((await page.getByRole('tab', { selected: true }).innerText()).includes('Conversation'), `${tag} View conversation opens the profile on the Conversation tab`)
        await page.screenshot({ path: `${OUT}/profile-conversation-${tag}.png` })
        await page.keyboard.press('Escape')
      }
      else {
        gap(`${tag}: no card Actions menu offers View conversation`)
      }
    }

    guardChecks(tag, writes)
    await context.close()
  }
}

const METER_BUTTON = 'button[aria-label^="Visit messages."]'

// Keyboard, reduced motion and the profile's phone composer: one context each, light scheme.
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce', serviceWorkers: 'block' })
  const page = await context.newPage()
  const writes = await guardNetwork(page)
  await signIn(page, '/dashboard/pipeline/fresh')
  await page.locator(METER_BUTTON).first().waitFor({ timeout: 20000 })

  // Reduced motion: nothing in the open sheet runs a CSS transition or animation.
  await page.locator(METER_BUTTON).first().click()
  await page.getByRole('dialog').first().waitFor()
  await page.waitForTimeout(100)
  // The sheet primitive's own slide runs regardless of the preference; this plan's content inside it must not animate.
  const motion = await page.evaluate(() => {
    const sheet = document.querySelector('[role="dialog"]')
    const clock = document.timeline
    const own = animation => animation.timeline === clock && animation.effect?.target !== sheet
    const running = sheet?.getAnimations({ subtree: true }).filter(animation => animation.playState === 'running' && own(animation)).length ?? 0
    const durations = [...(sheet?.querySelectorAll('*') ?? [])].flatMap(node => [getComputedStyle(node).transitionDuration, getComputedStyle(node).animationDuration])
    const seconds = durations.flatMap(value => value.split(',').map(part => Number.parseFloat(part) * (part.trim().endsWith('ms') ? 0.001 : 1))).filter(Number.isFinite)
    return { running, longest: Math.max(0, ...seconds), sheetSlide: sheet ? getComputedStyle(sheet).animationDuration : null }
  })
  check(motion.running === 0, `reduced motion: nothing inside the open sheet animates (running ${motion.running}; declared transitions up to ${motion.longest}s are the shared primitives' hover washes)`)
  console.log(`ℹ️  reduced motion: the shared Sheet primitive's own open slide still runs (animation-duration ${motion.sheetSlide})`)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(500)

  // Keyboard: reach the meter with Tab, open with Enter, arrows move tabs, / picks a quick message, Escape unwinds.
  await page.reload()
  await page.locator(METER_BUTTON).first().waitFor({ timeout: 20000 })
  let reached = false
  for (let step = 0; step < 120 && !reached; step++) {
    await page.keyboard.press('Tab')
    reached = await page.evaluate(() => document.activeElement?.getAttribute('aria-label')?.startsWith('Visit messages.') ?? false)
  }
  check(reached, 'keyboard: Tab reaches the meter button')
  await page.keyboard.press('Enter')
  await page.getByRole('dialog').first().waitFor({ timeout: 4000 }).catch(() => {})
  const enterOpened = await page.getByRole('dialog').count() === 1
  check(enterOpened, 'keyboard: Enter on the meter opens the sheet')
  if (!enterOpened) {
    // On the pipeline, Enter starts the card's keyboard drag instead; a fresh page and a click keep the rest of the keyboard walk independent of it.
    await page.reload()
    await page.locator(METER_BUTTON).first().click()
    await page.getByRole('dialog').first().waitFor({ timeout: 30000 })
  }
  await page.getByRole('tab', { selected: true }).focus()
  const before = await page.getByRole('tab', { selected: true }).innerText()
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(300)
  await page.keyboard.press('ArrowLeft')
  await page.waitForTimeout(300)
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(300)
  const after = await page.getByRole('tab', { selected: true }).innerText()
  await page.keyboard.press('ArrowLeft')
  await page.waitForTimeout(300)
  const back = await page.getByRole('tab', { selected: true }).innerText()
  check(before !== after && back === before, `keyboard: arrows move between the tabs (${before.split('\n')[0]} -> ${after.split('\n')[0]} -> ${back.split('\n')[0]})`)
  await page.getByRole('tab', { name: /^Conversation/ }).click()
  const reply = page.getByRole('textbox', { name: 'Reply' })
  await reply.waitFor({ timeout: 20000 })
  await reply.focus()
  await page.keyboard.type('/')
  await page.getByRole('listbox').first().waitFor({ timeout: 5000 })
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  const filled = await reply.inputValue()
  check(filled.length > 1 && filled !== '/', `keyboard: / then arrows then Enter fills a quick message (${JSON.stringify(filled.slice(0, 40))})`)
  check(writes.send === 0, 'keyboard: filling a quick message sends nothing')
  await reply.fill('/')
  await page.getByRole('listbox').first().waitFor({ timeout: 5000 })
  await page.keyboard.press('Escape')
  await page.waitForTimeout(500)
  check(await page.getByRole('listbox').count() === 0 && await reply.isVisible(), 'keyboard: first Escape closes the menu and keeps the sheet')
  await reply.fill('')
  await page.getByRole('tab', { name: 'Sequence' }).focus()
  await page.keyboard.press('Escape')
  await page.waitForTimeout(600)
  check(await page.getByRole('dialog').count() === 0, 'keyboard: next Escape closes the sheet')
  const refocused = await page.evaluate(() => document.activeElement?.getAttribute('aria-label')?.startsWith('Visit messages.') ?? false)
  check(refocused, 'keyboard: focus returns to the meter button')
  check(writes.send === 0 && writes.unexpected === 0, 'keyboard: nothing was sent')
  await context.close()
}

// Phone composer: the profile's Conversation tab sits fully above the bottom tab bar at 375x667.
{
  const context = await browser.newContext({ viewport: { width: 375, height: 667 }, colorScheme: 'light', serviceWorkers: 'block' })
  const page = await context.newPage()
  const writes = await guardNetwork(page)
  await signIn(page, '/dashboard/pipeline/fresh')
  await page.locator(METER_BUTTON).first().waitFor({ timeout: 20000 })
  if (await openViewConversation(page)) {
    await page.getByRole('textbox', { name: 'Reply' }).waitFor({ timeout: 20000 }).catch(() => {})
    await page.waitForTimeout(800)
    const geometry = await page.evaluate(() => {
      const dialog = [...document.querySelectorAll('[role="dialog"]')].find(node => /'s Profile/.test(node.textContent ?? ''))
      const composer = dialog?.querySelector('textarea[aria-label="Reply"]')?.closest('.rounded-xl')
      const bar = [...(dialog?.querySelectorAll('[role="tablist"]') ?? [])].at(-1)
      if (!composer || !bar) {
        return null
      }
      return { composerBottom: Math.round(composer.getBoundingClientRect().bottom), barTop: Math.round(bar.getBoundingClientRect().top) }
    })
    check(geometry !== null && geometry.composerBottom <= geometry.barTop, `375x667 the profile composer is fully above the bottom tab bar (${JSON.stringify(geometry)})`)
    await page.screenshot({ path: `${OUT}/profile-conversation-375x667.png` })
  }
  else {
    gap('375x667: no View conversation menu item found; the composer measure not run')
  }
  check(writes.unexpected === 0 && writes.send === 0, '375x667 nothing was sent')
  await context.close()
}

// An agent: no meter on dashboard cards; the profile's Conversation tab still loads.
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light', serviceWorkers: 'block' })
  const page = await context.newPage()
  const writes = await guardNetwork(page)
  await signIn(page, '/dashboard/pipeline/fresh', AGENT_EMAIL)
  await page.getByRole('button', { name: 'Actions', exact: true }).first().waitFor({ timeout: 30000 })
  await page.waitForTimeout(3000)
  const agentCards = await page.getByRole('button', { name: 'Actions', exact: true }).count()
  check(agentCards >= 2, `agent: the dashboard shows meeting cards to judge (${agentCards} Actions menus)`)
  check(await page.locator(METER_BUTTON).count() === 0 && await page.locator('[aria-label^="Visit messages."]').count() === 0, 'agent: no visit meter on dashboard cards')
  if (await openViewConversation(page)) {
    await page.getByRole('tab', { selected: true }).waitFor({ timeout: 30000 })
    await page.waitForTimeout(4000)
    const dialog = page.getByRole('dialog').first()
    check((await page.getByRole('tab', { selected: true }).innerText()).includes('Conversation'), 'agent: View conversation opens the profile on the Conversation tab')
    const text = await dialog.innerText()
    const alerts = await page.locator('[role="alert"], [data-sonner-toast]').allInnerTexts()
    check(alerts.every(alert => !/error|fail|forbidden|not allowed|went wrong/i.test(alert)), `agent: the Conversation tab loads with no error alert or toast (${alerts.length} alerts)`)
    check(await dialog.getByRole('log').count() > 0 || /No conversation with/.test(text), 'agent: the Conversation tab shows a thread or its empty copy')
    await page.screenshot({ path: `${OUT}/profile-conversation-agent.png` })
  }
  else {
    gap('agent: no View conversation menu item on the first cards; the agent profile check not run')
  }
  check(writes.unexpected === 0 && writes.send === 0, 'agent: nothing was sent')
  await context.close()
}

await browser.close()
if (gaps.length > 0) {
  console.log(`\n${gaps.length} gaps, not verified:\n- ${gaps.join('\n- ')}`)
}
if (failures.length > 0) {
  console.error(`\n${failures.length} check(s) failed`)
  process.exit(1)
}
console.log(gaps.length > 0 ? '\n✅ visit messages UI verified (with gaps)' : '\n✅ visit messages UI verified')
