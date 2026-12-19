import { tracking, exportHistory } from './history.js'
let recorder
import { Run, clamp } from './sim.js'
import { slotbar, editor, catalog } from './loadout-ui.js'
import { gearById } from './gear.js'
import { View } from './render.js'
const $ = (id) => document.getElementById(id)
const icon = (id) => '<svg><use href="#' + id + '"/></svg>'
const clock = (t) => [Math.floor(t / 60), Math.floor(t % 60)].map((n) => String(n).padStart(2, '0')).join(':')
const touch = matchMedia('(pointer: coarse)').matches
function read(key) {
  try {
    return localStorage.getItem('dc-' + key)
  } catch {}
}
function save(key, value) {
  try {
    localStorage.setItem('dc-' + key, value)
  } catch {}
}
let best = Number(read('best')) || 0,
  muted = read('mute') === 'true',
  ac
let mode = 'menu',
  view,
  run,
  prev = 0,
  lag = 0,
  count = 0,
  sample = 0
const keys = new Set(),
  mouse = { x: innerWidth / 2, y: innerHeight / 4 },
  joy = { x: 0, z: 0 }
const pressed = new Set()
let capture, updateSlots
const lastPlayed = {}
function sound(name) {
  if (muted || !ac) return
  const t = ac.currentTime
  if (t - (lastPlayed[name] ?? -1) < 0.046) return
  lastPlayed[name] = t
  function note(f, to, sec, vol, type = 'sine', delay = 0) {
    const osc = ac.createOscillator(),
      gain = ac.createGain(),
      start = t + delay
    osc.type = type
    osc.frequency.setValueAtTime(f, start)
    osc.frequency.exponentialRampToValueAtTime(to, start + sec)
    gain.gain.setValueAtTime(vol, start)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + sec)
    osc.connect(gain)
    gain.connect(ac.destination)
    osc.start(start)
    osc.stop(start + sec)
  }
  switch (name) {
    case 'warn':
      note(440, 490, 0.16, 0.065, 'square')
      note(440, 490, 0.16, 0.05, 'square', 0.18)
      break
    case 'shot':
      note(210, 46, 0.105, 0.07, 'sawtooth')
      note(940, 130, 0.044, 0.032, 'square')
      break
    case 'kill':
      note(136, 28, 0.19, 0.095, 'triangle')
      note(290, 46, 0.12, 0.04, 'square')
      break
    case 'boom':
      note(108, 21, 0.44, 0.21)
      note(67, 20, 0.32, 0.09, 'sawtooth')
      break
    case 'dash':
      note(86, 790, 0.24, 0.077, 'triangle')
      break
    case 'hurt':
      note(178, 26, 0.4, 0.125, 'sawtooth')
      break
    case 'chip':
      note(690 + Math.random() * 140, 1400, 0.1, 0.037)
      break
    case 'level':
    case 'start':
      ;[330, 495, 660, 990].forEach((f, i) => note(f, f, 0.31, 0.08, 'triangle', i * 0.072))
      break
    case 'end':
      ;[247, 185, 110, 55].forEach((f, i) => note(f, f * 0.86, 0.65, 0.09, 'triangle', i * 0.17))
      break
    default:
      note(610, 400, 0.11, 0.05, 'square')
  }
}
function unlock() {
  if (!ac && window.AudioContext) ac = new AudioContext()
  if (ac?.state === 'suspended') ac.resume()
}
function audioButton() {
  $('audio').innerHTML = icon(muted ? 'mute' : 'sound')
  $('audio').ariaLabel = $('audio').title = muted ? 'Enable sound' : 'Mute sound'
}
audioButton()
$('audio').onclick = () => {
  muted = !muted
  save('mute', muted)
  unlock()
  sound('click')
  audioButton()
}
if (!document.fullscreenEnabled) $('full').hidden = true
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {}
}
$('best').textContent = best ? clock(best) : '--:--'
for (let i = 0; i < 60; i++) {
  const a = document.createElement('b')
  a.style.cssText =
    'left:' +
    Math.random() * 99 +
    '%;top:' +
    Math.random() * 125 +
    '%;width:' +
    (1 + Math.random() * 6) +
    'px;animation-delay:-' +
    Math.random() * 6 +
    's;animation-duration:' +
    (4 + Math.random() * 7) +
    's'
  $('ash').append(a)
}
async function logo() {
  await document.fonts.load('480px Anton')
  const canvas = $('title'),
    g = canvas.getContext('2d')
  g.font = '490px Anton'
  function word(text, y, w, h, c) {
    const m = g.measureText(text)
    g.setTransform(
      w / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight),
      0,
      -0.11,
      h / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent),
      120 - 0.11 * y,
      y,
    )
    g.fillStyle = c
    g.fillText(text, m.actualBoundingBoxLeft, -m.actualBoundingBoxDescent)
  }
  word('DEAD', 482, 950, 462, '#fff8e9')
  word('CIRCUIT', 931, 1160, 416, '#ff581a')
  g.resetTransform()
  g.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 12500; i++) {
    const x = Math.random() * 1250,
      y = Math.random() * 950,
      s = Math.random() ** 6 * 6 + 0.6
    g.globalAlpha = Math.random() * 0.89
    g.fillRect(x, y, s, s * 0.67)
    if (i % 40 === 0) g.fillRect(x, y, Math.random() * 52, 1.75)
  }
}
logo()
function resetInput() {
  keys.clear()
  pressed.clear()
  joy.x = joy.z = 0
  $('stick').firstElementChild.style.transform = ''
}
function screen(next) {
  $('panel').onpointerdown = null
  mode = document.body.dataset.mode = next
  $('dialog').scrollTop = 0
  $('home').hidden = !['menu', 'controls', 'error'].includes(mode)
  $('hud').hidden = $('halt').hidden = mode !== 'play'
  $('dialog').hidden = mode === 'play' || mode === 'menu'
  $('flash').style.opacity = 0
  if (mode !== 'play') {
    resetInput()
  }
  document.activeElement?.blur()
}
const heading = (tag, name) => '<div class="label"><i></i>' + tag + '</div><h2>' + name + '</h2>'
function controls(back) {
  screen('controls')
  if (back === 'pause') $('home').hidden = true
  const binds = touch
    ? [
        ['Move', 'Left stick'],
        ['Aim', 'Drag on street'],
        ['Activate', 'Hold slot'],
        ['Pause', 'Ⅱ'],
      ]
    : [
        ['Move', 'W A S D / Arrows'],
        ['Aim', 'Move mouse'],
        ['Start bindings', 'Left click / Shift'],
        ['Salvage', 'Drag to slot / Skip'],
        ['Pause & loadout', 'Tab / Esc'],
      ]
  $('panel').innerHTML =
    heading('Field manual', 'Controls') +
    '<dl>' +
    binds.map(([n, v]) => '<div><dt>' + n + '</dt><dd><kbd>' + v + '</kbd></dd></div>').join('') +
    '</dl><p>Hold a key to repeat. All gear starts on Auto except Dash.<br>Drag to swap gear or transfer mods. New gear replaces the old item and keeps its mods.<br>After three active mods, each extra mod slows that item.<br>Collect blue chips for salvage. Green chips repair hull.<br>Dash follows your movement direction. Aim grenades at the landing spot.</p><div class="details">Every minute, hunt the Warden for 24 XP and a repair chip.</div><div class="stack"><button id="catalog">Item index</button><button id="back" class="primary">Back</button></div>'
  $('catalog').onclick = () => catalog($('panel'), () => controls(back))
  $('back').onclick = () => (back === 'pause' ? pause() : screen('menu'))
}
$('guide').onclick = () => {
  unlock()
  sound('click')
  controls('menu')
}
function start() {
  unlock()
  try {
    view ??= new View($('world'))
  } catch (error) {
    console.error(error)
    screen('error')
    $('panel').innerHTML =
      heading('Graphics error', 'WebGL 2 required') +
      '<p>Enable hardware acceleration in a WebGL 2 browser and reload the game.</p>'
    return
  }
  recorder = tracking()
  run = new Run(sound, recorder.stats)
  resetInput()
  count = sample = 0
  view.quality = 1
  view.resize()
  sound('start')
  resume()
}
$('start').onclick = start
function resume() {
  screen('play')
  run.stats.configuration(run)
  updateSlots = slotbar(run.loadout, keys, pressed)
  unlock()
  hud()
  view.draw(run, 0.1)
  lag = 0
  prev = performance.now()
}
function pause() {
  screen('pause')
  recorder.save(run)
  capture = editor(run, {
    sound,
    done: pause,
    resume,
    help: () => controls('pause'),
    quit: () => end(true),
  })
}
$('halt').onclick = $('manage').onclick = pause
function debrief() {
  const totals = new Map()
  for (const row of run.stats.data.builds) {
    if (!row.uses) continue
    const item = totals.get(row.gear) || { name: gearById[row.gear].name, damage: 0, kills: 0 }
    item.damage += row.damage
    item.kills += row.kills
    totals.set(row.gear, item)
  }
  const rows = [...totals.values()].sort((a, b) => b.damage - a.damage)
  const fatal = run.stats.data.fatal
  const reason = fatal
    ? 'Final hit • ' +
      fatal.source.replace('mortarBot', 'gunner').replace('.', ' ') +
      '  −' +
      fatal.amount +
      ' hull'
    : 'Equipment report'
  return rows.length
    ? `<details class="recap"><summary>${reason}</summary><table><thead><tr><th>Equipment</th><th>Damage</th><th>Kills</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${r.name}</td><td>${Math.round(r.damage).toLocaleString()}</td><td>${r.kills}</td></tr>`).join('')}</tbody></table></details>`
    : ''
}
function end(retired = false) {
  recorder.save(run, retired ? 'abandoned' : 'death')
  screen('end')
  sound('end')
  const record = run.time > best
  if (record) {
    best = run.time
    save('best', best)
    $('best').textContent = clock(best)
  }
  $('panel').innerHTML =
    heading(retired ? 'Run abandoned' : 'Signal lost', clock(run.time)) +
    '<p>Wave ' +
    run.wave +
    ' &nbsp; / &nbsp; ' +
    run.kills +
    ' machines destroyed &nbsp; / &nbsp; Level ' +
    run.p.level +
    '</p><div class="details">' +
    (record ? 'New best time' : 'Best time &nbsp; ' + clock(best)) +
    '</div>' +
    debrief() +
    '<div class="stack"><button class="primary" id="retry">' +
    icon('play') +
    'Run again</button><button id="homeButton">Main menu</button></div>'
  $('retry').onclick = start
  $('homeButton').onclick = () => screen('menu')
}
function hud() {
  const p = run.p
  function label(id, val) {
    const el = $(id)
    if (el.textContent !== String(val)) el.textContent = val
  }
  label('time', clock(run.time))
  label('score', run.kills)
  label('wave', 'Wave ' + String(run.wave).padStart(2, '0'))
  const boss = run.bots.find((e) => e.type === 'warden' && e.hp > 0)
  $('boss').hidden = !boss
  if (boss) $('bossHull').style.transform = 'scaleX(' + boss.hp / boss.max + ')'
  label('level', p.level)
  label('hp', p.hp)
  label('max', '/ ' + p.max)
  if ($('hotbar').childElementCount !== run.loadout.slots.length)
    updateSlots = slotbar(run.loadout, keys, pressed)
  updateSlots()
  $('health').style.transform = 'scaleX(' + p.hp / p.max + ')'
  $('xp').style.transform = 'scaleX(' + p.xp / p.need + ')'
  $('flash').style.opacity = p.hurt * 2.6
  label(
    'hint',
    run.time < 5
      ? touch
        ? 'Drag to aim • Hold slot to use'
        : 'WASD move   /   Mouse aim   /   Shift dash   /   Tab loadout'
      : run.time < 10 && p.level === 1
        ? 'Collect blue chips to level up'
        : run.nextBoss - run.time < 3
          ? 'Warden inbound'
          : run.time % 30 > 23
            ? 'Swarm active'
            : '',
  )
}
addEventListener('keydown', (e) => {
  if (e.repeat) return
  const key = e.code
  if (e.target.id === 'filter' && key !== 'Escape') return
  if (e.shiftKey && key === 'F8') {
    e.preventDefault()
    if (mode === 'play') pause()
    exportHistory()
    return
  }
  if (mode === 'pause' && capture(key)) {
    e.preventDefault()
    return
  }
  if (key === 'Tab' && ['play', 'pause'].includes(mode)) e.preventDefault()
  if (key === 'Escape' || key === 'KeyP' || (key === 'Tab' && ['play', 'pause'].includes(mode))) {
    if (mode === 'play') pause()
    else if (mode === 'pause') resume()
    else if (mode === 'controls') $('back').click()
    return
  }
  if (mode === 'menu' && key === 'Enter' && document.activeElement === document.body) start()
  if (mode !== 'play') return
  keys.add(key)
  pressed.add(key)
  if (key === 'Space') e.preventDefault()
})
addEventListener('keyup', (e) => keys.delete(e.code))
addEventListener('pagehide', () => recorder?.save(run))
addEventListener('blur', () => {
  if (mode === 'play') pause()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') pause()
})
addEventListener('resize', () => view?.resize())
addEventListener('contextmenu', (e) => {
  if (mode === 'pause' || mode === 'play') e.preventDefault()
})
addEventListener('mousedown', (e) => {
  if (e.sourceCapabilities?.firesTouchEvents) return
  const k = 'Mouse' + e.button
  if (mode === 'pause' && capture(k)) {
    e.preventDefault()
    return
  }
  if (mode !== 'play' || (e.target !== $('world') && !e.target.closest('#hotbar'))) return
  keys.add(k)
  pressed.add(k)
  e.preventDefault()
})
addEventListener('mouseup', (e) => keys.delete('Mouse' + e.button))
function trackPointer(e) {
  if (e.pointerType === 'touch' && e.target !== $('world')) return
  mouse.x = e.clientX
  mouse.y = e.clientY
}
addEventListener('pointermove', trackPointer)
addEventListener('pointerdown', trackPointer)
const stick = $('stick')
function steer(e) {
  const r = stick.getBoundingClientRect(),
    x = e.clientX - r.x - r.width / 2,
    z = e.clientY - r.y - r.height / 2,
    n = Math.max(34, Math.hypot(x, z))
  joy.x = x / n
  joy.z = z / n
  stick.firstElementChild.style.transform = 'translate(' + joy.x * 34 + 'px,' + joy.z * 34 + 'px)'
}
stick.onpointerdown = (e) => {
  stick.setPointerCapture(e.pointerId)
  steer(e)
}
stick.onpointermove = (e) => {
  if (stick.hasPointerCapture(e.pointerId)) steer(e)
}
stick.onlostpointercapture = () => {
  joy.x = joy.z = 0
  stick.firstElementChild.style.transform = ''
}
function loop(now) {
  requestAnimationFrame(loop)
  if (mode !== 'play') return
  run.stats.frame(now - prev)
  const dt = clamp((now - prev) / 1000, 0, 0.12)
  prev = now
  sample += dt
  count++
  if (count >= 100) {
    if (sample > 2.4 && view.quality > 0.68) {
      view.quality *= 0.82
      view.resize()
    }
    count = sample = 0
  }
  const down = (a, b) => Number(keys.has(a) || keys.has(b))
  const input = {
    x: down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft') + joy.x,
    z: down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp') + joy.z,
    held: keys,
    pressed,
    aim: view.aim(run.p, mouse.x, mouse.y),
    range: view.range,
  }
  lag += dt
  while (lag >= 1 / 60) {
    run.step(1 / 60, input)
    pressed.clear()
    lag -= 1 / 60
  }
  view.draw(run, dt)
  hud()
  if (run.p.hp <= 0) end()
  else if (run.choices.length) pause()
  else recorder.checkpoint(run)
}
requestAnimationFrame(loop)
