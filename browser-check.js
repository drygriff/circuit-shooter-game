import { serve } from './server.mjs'
import { once } from 'node:events'
import os from 'node:os'
import path from 'node:path'
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import fs from 'node:fs'
fs.mkdirSync('qa', { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => {
    console.log(e.stack)
    errors.push(e)
  })
  page.on('console', (m) => console.log(m.type(), m.text().slice(0, 300)))
  const code = await build({
    stdin: {
      contents:
        fs.readFileSync('main.js', 'utf8') + '; window.test={get g(){return run},get v(){return view}}',
      resolveDir: process.cwd(),
    },
    bundle: true,
    write: false,
  })
  fs.writeFileSync(
    'qa/test.html',
    fs
      .readFileSync('dist/Dead Circuit.html', 'utf8')
      .replace(
        /<script>[\s\S]*<\/script>/,
        () => '<script>' + code.outputFiles[0].text.replaceAll('</script', '<\\/script') + '</script>',
      ),
  )
  await page.goto(pathToFileURL('qa/test.html').href)
  page.setDefaultTimeout(8000)
  const snap = async (n) => page.screenshot({ path: 'qa/' + n + '.jpg', quality: 90 })
  await page.click('#guide')
  await page.click('#catalog')
  await snap('index')
  if ((await page.locator('#entries article').count()) !== 24) throw Error('Equipment index incomplete')
  await page.click('[data-list="Mod"]')
  if ((await page.locator('#entries article').count()) !== 40) throw Error('Mod index incomplete')
  await page.fill('#filter', 'Scavenger')
  await page.waitForSelector('#entries article:only-child')
  await page.keyboard.press('Escape')
  await page.click('#back')
  await page.click('#start')
  await page.mouse.move(1100, 360)
  await page.waitForFunction(() => Math.cos(test.g.p.angle) > 0.95)
  await page.evaluate(() => {
    test.g.loadout.setAuto('rifle', false)
    test.g.p.ifr = 180
    test.g.bots.length = 0
  })
  await page.mouse.move(180, 360)
  await page.waitForFunction(() => Math.cos(test.g.p.angle) < -0.95 && !test.g.centres.length)
  await page.mouse.down()
  await page.waitForFunction(() =>
    test.g.centres.some((a) => a.s.id === 'rifle' && Math.cos(a.angle) < -0.95),
  )
  await page.mouse.up()
  await page.keyboard.down('KeyD')
  await page.keyboard.press('Shift')
  await page.waitForFunction(() => test.g.loadout.items.get('dash').cd > 0)
  await page.keyboard.up('KeyD')
  await page.evaluate(() => (test.g.p.xp = 9))
  const lane = (i) => '[data-lane="' + i + '"]'
  const part = (id) => '[data-part="' + id + '"]'
  const drag = async (from, to) => {
    const src = page.locator(from).first(),
      dst = page.locator(to).first()
    await src.scrollIntoViewIfNeeded()
    const box = await src.boundingBox(),
      end = await dst.boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 12 })
    await page.mouse.up()
  }
  await page.waitForSelector('.salvage')
  await page.locator('.offers .chip').first().hover()
  await page.waitForSelector('#inspect')
  await snap('pick')
  await drag('.offers .chip', '[data-scrap]')
  await page.waitForSelector('.salvage')
  await page.click('[data-auto="0"]')
  await drag(part('rifle'), lane(1))
  await page.waitForSelector('[data-auto="1"][aria-pressed="true"]')
  await page.waitForSelector('[data-auto="0"][aria-pressed="false"]')
  await page.waitForSelector(lane(1) + ' ' + part('rifle'))
  const frozen = await page.evaluate(() => test.g.time)
  await drag('.offers .chip', lane(1))
  await page.waitForSelector('#resume')
  await drag(lane(1) + ' .chip', lane(0))
  await page.waitForSelector(lane(0) + ' .chip')
  if ((await page.evaluate(() => test.g.time)) !== frozen) throw Error('Picking or rearranging resumed time')
  await page.click('#resume')
  await page.evaluate(() => {
    test.g.p.level = 4
    test.g.p.xp = test.g.p.need
  })
  await page.waitForSelector('.salvage')
  await drag('.offers .chip', lane(2))
  await page.waitForSelector('.salvage')
  await page.mouse.move(1, 1)
  await snap('fit')
  await page.setViewportSize({ width: 360, height: 800 })
  await snap('mobile-fit')
  if (
    await page.evaluate(() =>
      [...document.querySelectorAll('.offers .part,#skip')].some(
        (b) => b.getBoundingClientRect().right > innerWidth,
      ),
    )
  )
    throw Error('Salvage clips on a small phone')
  await page.setViewportSize({ width: 1280, height: 720 })
  await drag('.offers .machine', lane(2))
  await page.waitForSelector('#resume')
  await page.click('[data-bind="1"].auto-key')
  await page.keyboard.press('KeyF')
  await page.waitForFunction(
    () =>
      test.g.loadout.slots[1].id === 'rifle' &&
      test.g.loadout.slots[1].key === 'KeyF' &&
      test.g.loadout.items.get('rifle').auto &&
      test.g.loadout.items.get('dash').mods.length === 1,
  )
  await drag(lane(0) + ' .chip', '[data-scrap]')
  await page.waitForFunction(() => test.g.loadout.owners.size === 0)
  await page.click('#resume')
  await page.evaluate(() => {
    test.g.p.hp = 47
    test.g.p.xp = test.g.p.need
  })
  await page.waitForSelector('.salvage')
  await page.keyboard.press('Escape')
  await page.click('#skip')
  await page.waitForSelector('#resume')
  await page.evaluate(() => {
    const l = test.g.loadout
    if (l.items.size !== 3 || l.owners.size || test.g.p.hp !== 77) throw Error('Invalid skip result')
    if (!l.items.has('stride')) l.add('stride', 2)
    l.install('arc', 'stride')
    l.install('sprint', 'dash')
    l.install('gravity', 'dash')
    for (const id of ['fan', 'echo', 'burst', 'nova', 'rapid']) l.install(id, 'rifle')
  })
  await page.click('#resume')
  await page.keyboard.press('Tab')
  await page.hover('.sleep')
  await snap('loadout')
  await drag(part('burst'), lane(2))
  await page.waitForFunction(() => test.g.loadout.items.get('stride').spec.active.has('arc'))
  await page.waitForFunction(() => test.g.loadout.items.get('rifle').spec.heat === 15)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.mouse.move(1, 1)
  await snap('mobile-loadout')
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.click('#help')
  await page.click('#back')
  await page.click('#resume')
  await page.evaluate(() => {
    const g = test.g
    g.time = 68
    g.p.hp = 100
    g.p.ifr = 20
    g.p.need = 99999
    const l = g.loadout
    l.install('fan', 'rifle')
    l.install('echo', 'rifle')
    // Force the stress loadout for the horde test.
    for (const item of l.items.values()) item.auto = true
    for (let i = 0; i < 30; i++)
      g.spawn(['spider', 'ram', 'hound', 'drone', 'walker'][i % 5], 7 + Math.random() * 9)
  })
  await page.evaluate(() => {
    const g = test.g
    g.loadout.unlock(23)
    for (const id of ['bomb', 'coil', 'sentry']) g.loadout.add(id)
    g.spawn('mortarBot', 6, 0)
    g.spawn('warden', 7, Math.PI)
  })
  await page.waitForFunction(() => test.g.centres.some((a) => a.s.id === 'coil'))
  await page.keyboard.press('Space')
  await snap('action')
  console.log(
    await page.evaluate(async () => {
      const g = test.g,
        v = test.v
      g.time = 400
      g.p.ifr = 999
      g.loadout.unlock(68)
      for (const id of ['well', 'saw', 'mine', 'pulse', 'disc', 'scatter', 'stride']) g.loadout.add(id)
      if (g.loadout.slots.some((s) => !s.id)) throw Error('Missing stress equipment')
      for (const item of g.loadout.items.values()) item.auto = true
      const results = []
      for (let i = 0; i < 42; i++) {
        while (g.bots.length < 400)
          g.spawn(['spider', 'ram', 'hound', 'drone', 'walker'][g.id % 5], 8 + Math.random() * 14)
        results.push(await new Promise((r) => requestAnimationFrame(r)))
      }
      return { info: v.renderer.info.render, quality: v.quality, fps: 36000 / (results[41] - results[5]) }
    }),
  )
  await snap('stress')
  await page.keyboard.press('Tab')
  await page.waitForSelector('[data-lane="7"]')
  await page.mouse.move(1, 1)
  await snap('eight')
  await page.click('#resume')
  await page.evaluate(() => (test.g.p.hp = 0))
  await page.click('.recap summary')
  await page.waitForSelector('.recap td')
  await page.click('#retry')
  await page.waitForFunction(
    () => test.g.loadout.items.get('rifle').auto && !test.g.loadout.items.get('dash').auto,
  )
  await page.waitForSelector('#hud')
  await page.keyboard.press('Escape')
  await page.click('#quit')
  await page.click('#homeButton')
  await page.setViewportSize({ width: 390, height: 844 })
  await snap('mobile')
  // Reload to force the export to use IndexedDB instead of session memory.
  await page.reload()
  const download = page.waitForEvent('download')
  await page.keyboard.press('Shift+F8')
  const archive = JSON.parse(fs.readFileSync(await (await download).path(), 'utf8'))
  const death = archive.find((r) => r.outcome === 'death')
  if (
    archive.length !== 2 ||
    !death ||
    !archive.some((r) => r.outcome === 'abandoned') ||
    archive.some(
      (r) => r.kind !== 'automated' || r.version !== JSON.parse(fs.readFileSync('package.json')).version,
    ) ||
    !death.builds.some((r) => r.uses > 0) ||
    !death.decisions.some((d) => d.chosen === 'skip')
  )
    throw Error('Run archive lost a draft, a build or a terminal outcome')
  console.log('Verified saved runs after reload and export:', archive.length)
  await page.click('#start')
  await page.waitForFunction(() => test.g.loadout.items.get('rifle').cd > 0)
  await page.keyboard.press('Tab')
  await page.click('[data-auto="0"][aria-pressed="true"]')
  await page.reload()
  await page.click('#start')
  await page.waitForFunction(() => test.g.loadout.items.get('rifle').auto)
  console.log('Verified Auto after swaps, rebind, retry and reload defaults')
  // Exercise the launcher with an isolated browser profile and disposable directory.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dead-circuit-chrome-'))
  const server = serve(() => fs.readFileSync('qa/test.html', 'utf8'), dir, 0)
  try {
    await once(server, 'listening')
    const session = await browser.newPage()
    session.setDefaultTimeout(10000)
    await session.goto('http://127.0.0.1:' + server.address().port)
    await session.click('#start')
    await session.waitForFunction(() => test.g.time > 0)
    const saved = session.waitForResponse(
      (r) => r.request().method() === 'POST' && r.url().includes('/runs/'),
    )
    await session.evaluate(() => {
      test.g.stats.data.kind = 'play'
      test.g.p.hp = 0
    })
    await session.waitForSelector('#retry')
    if ((await saved).status() !== 204) throw Error('Local recorder did not accept the run')
    const files = fs.readdirSync(dir)
    if (files.length !== 1 || JSON.parse(fs.readFileSync(path.join(dir, files[0]))).outcome !== 'death')
      throw Error('No final run on disk')
    console.log('Verified local recorder in Chrome')
    await session.close()
  } finally {
    server.close()
    fs.rmSync(dir, { recursive: true, force: true })
  }
  if (errors.length) throw Error('Browser errors')
} finally {
  await browser.close()
}
