import { modById, gearById, compile, keyName, cadence, reasons, unlocks } from './gear.js'
const glyph = (k) => '<svg viewBox="0 0 24 24"><path d="' + k.path + '"/></svg>'
const $ = (id) => document.getElementById(id)

const num = (i) => String(i + 1).padStart(2, '0')
function stats(s) {
  return (
    '<div class="numbers"><span>' +
    cadence(s) +
    ' ' +
    (s.cycle < 0.5 ? 'rate' : 'cycle') +
    '</span><span>' +
    +s.power.toFixed(1) +
    ' power</span>' +
    (s.heat ? '<span class="missing">Heat +' + s.heat + '% cycle time</span>' : '') +
    (s.damage ? '' : '<span>No base hit</span>') +
    (s.radius || s.turret || s.pulse
      ? '<span>' +
        +((s.radius || s.turret || s.pulse) * s.area).toFixed(1) +
        ' m ' +
        (s.turret ? 'range' : 'radius') +
        '</span>'
      : '') +
    '</div>'
  )
}
export function catalog(panel, back) {
  panel.innerHTML = `<div class="catalog"><header><button id="back">Back</button>
  <button data-list="Equipment">Equipment</button><button data-list="Mod">Mods</button></header>
  <input id="filter" type="search" aria-label="Search names and effects" placeholder="Search names and effects">
  <div id="entries"></div></div>`
  $('back').onclick = back
  const tabs = panel.querySelectorAll('[data-list]')
  function show(group) {
    for (const b of tabs) b.setAttribute('aria-pressed', group === b.dataset.list)
    const list = Object.values(group === 'Equipment' ? gearById : modById).sort((a, b) =>
      a.name.localeCompare(b.name),
    )
    function filter() {
      const q = $('filter').value.trim().toLowerCase()
      $('entries').innerHTML =
        list
          .filter((k) => (k.name + ' ' + k.desc + ' ' + (reasons[k.needs] || '')).toLowerCase().includes(q))
          .map(
            (k) =>
              `<article class="${group === 'Mod' ? 'cyan' : ''}">${glyph(k)}<div><b>${k.name}</b><p>${k.desc}</p>${k.type === 'Equipment' ? stats(compile(k.id, [])) : k.needs ? '<div class="requires">' + reasons[k.needs] + '</div>' : ''}</div></article>`,
          )
          .join('') || '<p>No matching items.</p>'
      $('entries').scrollTop = 0
    }
    $('filter').oninput = filter
    filter()
  }
  tabs.forEach(
    (b) =>
      (b.onclick = () => {
        $('filter').value = ''
        show(b.dataset.list)
      }),
  )
  show('Equipment')
}
export function slotbar(loadout, held, pressed) {
  $('hotbar').innerHTML = loadout.slots
    .map((slot, i) => {
      const item = loadout.items.get(slot.id)
      return (
        '<button aria-label="' +
        (item?.spec.name || 'Empty') +
        '" data-slot="' +
        i +
        '"><kbd>' +
        (item?.auto ? 'Auto' : keyName(slot.key)) +
        '</kbd>' +
        (item ? glyph(item.spec) : '<b>+</b>') +
        '<span class="hudTip">' +
        (item ? '<b>' + item.spec.name + '</b><p>' + item.spec.desc + '</p>' + stats(item.spec) : 'Empty') +
        '</span><small></small><em></em></button>'
      )
    })
    .join('')
  const nodes = [...$('hotbar').children]
  nodes.forEach((b, i) => {
    b.onpointerdown = (e) => {
      if (e.pointerType !== 'touch') return
      b.setPointerCapture(e.pointerId)
      held.add('Touch' + i)
      pressed.add('Touch' + i)
    }
    b.onlostpointercapture = () => held.delete('Touch' + i)
  })
  return () => {
    for (const [i, slot] of loadout.slots.entries()) {
      const item = loadout.items.get(slot.id)
      if (!item) continue
      const node = nodes[i]
      node.lastChild.style.transform = 'scaleX(' + (1 - item.cd / item.spec.cycle) + ')'
      node.classList.toggle('firing', item.auto || held.has(slot.key) || held.has('Touch' + i))
      const label = item.cd > 0.05 && item.spec.cycle >= 0.5 ? item.cd.toFixed(1) : ''
      if (node.children[3].textContent !== label) node.children[3].textContent = label
    }
  }
}

// The board is shared by level-up and pause. Only a successful drop into a
// slot can consume a draft choice. Other moves only edit the owned loadout.
export function editor(run, handlers) {
  const { loadout, choices } = run,
    { slots, items, owners } = loadout
  const panel = $('panel'),
    pending = choices.length > 0
  let listening = -1,
    drag = null,
    selected = null,
    frame = 0
  const entry = (id) => gearById[id] || modById[id]
  function tile(id, offer = -1) {
    const k = entry(id),
      owner = items.get(owners.get(id))
    const dormant = owner && !owner.spec.active.has(id)
    return `<button type="button" class="part ${gearById[id] ? 'machine' : 'chip'} ${dormant ? 'sleep' : ''}" data-part="${id}" data-offer="${offer}" aria-label="${k.name}${dormant ? ', dormant' : ''}">${glyph(k)}${dormant ? '<b>!</b>' : ''}</button>`
  }
  function meter(spec, previous) {
    if (!spec) return 'Empty'
    const before = previous && previous.cycle !== spec.cycle ? cadence(previous) + ' → ' : ''
    return (
      '<span>' +
      before +
      cadence(spec) +
      '</span><b class="' +
      (spec.heat ? 'hot' : '') +
      '">' +
      (spec.heat ? 'Heat +' + spec.heat + '%' : spec.active.size + ' active') +
      '</b>'
    )
  }
  function column(slot, i) {
    const a = items.get(slot.id)
    return `<div class="lane" data-lane="${i}" role="group" aria-label="Slot ${i + 1}">
    <div class="bindrow"><span>${num(i)}</span><button class="${a?.auto && listening !== i ? 'auto-key' : ''}" data-bind="${i}" title="Change binding" aria-label="Bind slot ${i + 1}">${listening === i ? '…' : keyName(slot.key)}</button></div>
    <div class="socket">${a ? tile(slot.id) : '<div class="vacant">+</div>'}</div>
    <button class="automatic" data-auto="${i}" aria-pressed="${a?.auto ?? false}" ${a ? '' : 'disabled'} title="${a ? 'Repeat whenever ready' : 'Equip an item first'}" aria-label="Auto for ${a?.spec.name || 'empty slot'}"><em></em>Auto</button>
    <div class="meter">${meter(a?.spec)}</div>
    <div class="chain ${a?.mods.length >= 3 ? 'many' : ''}">${a ? a.mods.map((id) => tile(id)).join('') : ''}${a ? '<div class="vacant">+</div>' : ''}</div>
  </div>`
  }
  function render() {
    const scroll = Array.from(panel.querySelectorAll('.lanes,.chain'), (n) => [n.scrollLeft, n.scrollTop])
    const next = unlocks[slots.length]
    panel.innerHTML = `<div class="bench" style="--count:${slots.length};--size:${Math.max(730, slots.length * 125)}px">
   <header><h2>Loadout</h2><span class="level">LV ${num(run.p.level - 1)}</span>
    ${pending ? '<div class="levelup"><i></i> Level up</div>' : '<button id="resume" class="primary">Resume</button>'}</header>
   ${
     pending
       ? `<div class="salvage"><div class="prompt"><strong>Salvage</strong><p>Drag one into a slot</p></div>
   <div class="offers">${choices.map((k, i) => tile(k.id, i)).join('')}</div><button id="skip" title="Skip for up to 20 hull">Skip ${run.skipRepair ? '<span>+' + run.skipRepair + ' hull</span>' : ''}</button></div>`
       : ''
   }
   <div class="bar"><div>Slots <b>${slots.length} / ${unlocks.length}</b></div>
   <div class="legend"><span>Equipment</span><span>Mods</span></div>
   <div>${next ? 'Next slot <b>LV ' + next + '</b>' : 'All slots online'}</div></div>
   <div class="lanes">${slots.map(column).join('')}</div>
   <div class="limits"><p><b>Heat</b> &nbsp; First 3 active mods are free. More increase this item’s cooldown.</p>
   <div data-scrap title="Drag an installed mod here to lose it"><svg viewBox="0 0 24 24"><path d="M3 6H21M9 6V3H15V6M6 6L7 21H17L18 6M10 10V17M14 10V17"/></svg>Discard mod</div></div>
   <div class="base"><p id="advice" aria-live="polite"></p><button id="help">Controls</button><button id="quit">Abandon run</button></div>
  </div><div id="inspect" role="tooltip" hidden></div>`
    panel.querySelectorAll('.lanes,.chain').forEach((n, i) => {
      if (scroll[i]) n.scrollTo(...scroll[i])
    })
    if (pending)
      $('skip').onclick = () => {
        run.skip()
        handlers.sound('click')
        handlers.done()
      }
    else {
      const button = $('resume')
      button.onclick = handlers.resume
      // Some touch browsers suppress the first synthetic click after a drag.
      // Require a fresh press on Resume, never the release of a dragged item.
      button.onpointerdown = (event) => {
        if (event.pointerType !== 'touch') return
        event.preventDefault()
        button.onpointerup = (up) => {
          if (
            up.pointerId !== event.pointerId ||
            !button.contains(document.elementFromPoint(up.clientX, up.clientY))
          )
            return
          button.onclick = button.onpointerup = null
          handlers.resume()
        }
      }
    }
    $('help').onclick = handlers.help
    $('quit').onclick = handlers.quit
    panel.querySelectorAll('[data-auto]').forEach(
      (b) =>
        (b.onclick = () => {
          const id = slots[b.dataset.auto].id
          const enabled = !items.get(id).auto
          loadout.setAuto(id, enabled)
          render()
        }),
    )
    panel.querySelectorAll('[data-bind]').forEach(
      (b) =>
        (b.onclick = () => {
          listening = +b.dataset.bind
          render()
        }),
    )
    for (const b of panel.querySelectorAll('[data-part]')) {
      b.onpointerenter = (e) => {
        if (e.pointerType !== 'touch' && !drag && !selected) inspect(b)
      }
      b.onpointerleave = () => {
        if (!selected) hideTip()
      }
      b.onfocus = () => {
        if (!drag && !selected) inspect(b)
      }
      b.onblur = () => {
        if (!selected) hideTip()
      }
      b.onpointerdown = (e) => begin(e, b)
    }
    advice()
  }
  function advice(text) {
    $('advice').textContent =
      text ||
      (listening >= 0
        ? 'Press a key or mouse button. Esc cancels.'
        : matchMedia('(pointer:coarse)').matches
          ? 'Tap to inspect. Drag to move.'
          : 'Hover to inspect. Drag to move. Click a key to rebind.')
  }
  function hideTip() {
    if ($('inspect')) $('inspect').hidden = true
  }
  function inspect(b) {
    const id = b.dataset.part,
      k = entry(id),
      tip = $('inspect')
    const a = items.get(id),
      parent = items.get(owners.get(id))
    const dormant = parent && !parent.spec.active.has(id)
    const info = a?.mods.map((key) => modById[key].name).join(' • ')
    tip.innerHTML = `<div class="tag">${k.type}${b.dataset.offer !== '-1' ? ' / Salvage' : ''}</div>
   <h3>${k.name}</h3><p>${k.desc}</p>
   ${gearById[id] && b.dataset.offer !== '-1' ? '<div class="missing">Replaces gear on drop. Keeps installed mods.</div>' : ''}
   ${gearById[id] ? stats(a?.spec || compile(id, [])) : ''}
   ${info ? '<p class="attached">' + info + '</p>' : ''}
   ${dormant ? '<div class="missing">Dormant • ' + reasons[k.needs] + '</div>' : k.needs ? '<div class="requires">' + reasons[k.needs] + '</div>' : ''}`
    tip.hidden = false
    const r = b.getBoundingClientRect()
    // Keep all offers visible while comparing them.
    const bounds = b.closest('.offers')?.getBoundingClientRect() || r
    let left = bounds.right + 14,
      top = r.y + (r.height - tip.offsetHeight) / 2
    if (
      left + tip.offsetWidth > innerWidth - 8 ||
      (r.x < bounds.left + bounds.width / 3 && bounds.left > tip.offsetWidth + 22)
    )
      left = bounds.x - tip.offsetWidth - 14
    if (left < 8) {
      left = (innerWidth - tip.offsetWidth) / 2
      top = r.top > tip.offsetHeight + 10 ? r.top - tip.offsetHeight - 9 : r.bottom + 9
    }
    tip.style.left = left + 'px'
    tip.style.top = Math.max(5, Math.min(top, innerHeight - tip.offsetHeight - 5)) + 'px'
  }
  function preview(b) {
    const id = b.dataset.part,
      isMod = !!modById[id]
    b.classList.add('origin')
    const fresh = +b.dataset.offer >= 0
    for (const lane of panel.querySelectorAll('[data-lane]')) {
      const item = items.get(slots[lane.dataset.lane].id)
      if (isMod && !item) {
        lane.classList.add('invalid')
        continue
      }
      const source = isMod && owners.get(id) === item.spec.id
      const projected = isMod
        ? compile(item.spec.id, source ? item.mods.filter((k) => k !== id) : [...item.mods, id])
        : fresh
          ? compile(id, item?.mods || [])
          : null
      if (projected) lane.querySelector('.meter').innerHTML = meter(projected, item?.spec)
      if (isMod && !source && !projected.active.has(id)) lane.classList.add('inactive')
      else if (fresh && !isMod && item) lane.classList.add('replacing')
      else if (!source) lane.classList.add('valid')
    }
    if (isMod && !fresh) panel.querySelector('[data-scrap]').classList.add('ready')
    advice(
      isMod
        ? 'Preview • Amber means dormant. Arrows show cycle changes.'
        : fresh
          ? 'Drop on occupied gear to lose it and keep its mods.'
          : 'Swap gear and its mods with another column.',
    )
  }
  function clear() {
    if (drag || selected) {
      for (const lane of panel.querySelectorAll('[data-lane]'))
        lane.querySelector('.meter').innerHTML = meter(items.get(slots[lane.dataset.lane].id)?.spec)
      panel.querySelector('[data-scrap]')?.classList.remove('ready')
    }
    cancelAnimationFrame(frame)
    drag?.ghost?.remove()
    if (drag?.b.hasPointerCapture(drag.pointer)) drag.b.releasePointerCapture(drag.pointer)
    drag = null
    selected = null
    panel
      .querySelectorAll('.valid,.invalid,.inactive,.origin,.over,.replacing')
      .forEach((n) => n.classList.remove('valid', 'invalid', 'inactive', 'origin', 'over', 'replacing'))
    hideTip()
    if ($('advice')) advice()
  }
  function destination(x, y) {
    return document.elementFromPoint(x, y)?.closest('[data-lane],[data-scrap]')
  }
  function move(b, target) {
    const id = b.dataset.part,
      offer = +b.dataset.offer
    clear()
    if (!target) return
    if (target.hasAttribute('data-scrap')) {
      if (offer >= 0 || !modById[id]) {
        advice('Only installed mods can be discarded.')
        return
      }
      loadout.discard(id)
      render()
      advice(entry(id).name + ' discarded.')
      handlers.sound('click')
      return
    } else {
      const i = +target.dataset.lane,
        slot = slots[i]
      if (modById[id] && !slot.id) {
        advice('Equip this slot before fitting a mod.')
        return
      }
      if (offer >= 0) {
        if (run.pick(offer, i)) {
          handlers.sound('click')
          handlers.done()
        }
        return
      }
      if (modById[id]) loadout.install(id, slot.id)
      else loadout.equip(i, id)
    }
    render()
    handlers.sound('click')
  }
  function scrollEdges() {
    if (!drag?.ghost) return
    const strip = panel.querySelector('.lanes'),
      r = strip.getBoundingClientRect()
    if (drag.y > r.top && drag.y < r.bottom) {
      if (drag.x < r.left + 26) strip.scrollLeft -= 7
      if (drag.x > r.right - 26) strip.scrollLeft += 7
    }
    if (drag.y < 30) $('dialog').scrollTop -= 6
    if (drag.y > innerHeight - 30) $('dialog').scrollTop += 6
    const target = destination(drag.x, drag.y)
    if (target !== drag.target) {
      drag.target?.classList.remove('over')
      target?.classList.add('over')
      if (target?.matches('[data-scrap].ready'))
        advice('Release to lose ' + entry(drag.b.dataset.part).name + '.')
      else if (target?.matches('.replacing'))
        advice('Release to replace ' + entry(slots[target.dataset.lane].id).name + '. Mods stay in the slot.')
      else if (drag.target?.matches('[data-scrap],.replacing'))
        advice('Drop on a slot to install. Release outside to cancel.')
      drag.target = target
    }
    frame = requestAnimationFrame(scrollEdges)
  }
  function begin(e, b) {
    if (e.button !== 0 || listening >= 0 || drag) return
    if (selected && selected !== b && b.closest('[data-lane]')) {
      e.preventDefault()
      move(selected, b.closest('[data-lane]'))
      return
    }
    const toggle = selected === b
    clear()
    e.preventDefault()
    b.setPointerCapture(e.pointerId)
    drag = { b, pointer: e.pointerId, x: e.clientX, y: e.clientY, toggle }
    b.onpointermove = (ev) => {
      if (!drag || ev.pointerId !== drag.pointer) return
      if (!drag.ghost) {
        if (Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) < 5) return
        const ghost = b.cloneNode(true)
        ghost.removeAttribute('data-part')
        ghost.removeAttribute('data-offer')
        ghost.id = 'ghost'
        ghost.setAttribute('aria-hidden', 'true')
        panel.append(ghost)
        drag.ghost = ghost
        preview(b)
        frame = requestAnimationFrame(scrollEdges)
      }
      drag.x = ev.clientX
      drag.y = ev.clientY
      drag.ghost.style.left = drag.x + 'px'
      drag.ghost.style.top = drag.y + 'px'
    }
    b.onpointerup = (ev) => {
      if (!drag || ev.pointerId !== drag.pointer) return
      if (drag.ghost) move(b, destination(ev.clientX, ev.clientY))
      else {
        clear()
        if (ev.pointerType === 'mouse') inspect(b)
        else if (!toggle) {
          selected = b
          preview(b)
          inspect(b)
        }
      }
    }
    b.onpointercancel = () => clear()
    b.onlostpointercapture = () => {
      if (drag?.b === b) clear()
    }
  }
  panel.onpointerdown = (e) => {
    if (!selected || e.target.closest('[data-part]')) return
    const target = e.target.closest('[data-lane],[data-scrap]')
    if (target && !e.target.closest('button')) {
      e.preventDefault()
      move(selected, target)
    } else clear()
  }
  render()
  return (key) => {
    if (drag || selected) {
      if (key === 'Escape' || key === 'Tab' || key === 'KeyP') clear()
      return !key.startsWith('Mouse')
    }
    if (listening < 0) {
      if (pending && ['Escape', 'Tab', 'KeyP'].includes(key)) {
        advice('Drag one reward into a slot, or click Skip to continue.')
        return true
      }
      return false
    }
    if (key === 'Escape') listening = -1
    else if (
      !/^(Key[A-Z]|Digit[0-9]|Shift(Left|Right)|Space|Mouse[012]|Numpad[0-9]|Comma|Period|Slash|Semicolon|Quote|BracketLeft|BracketRight|Minus|Equal|Backquote)$/.test(
        key,
      ) ||
      /^Key[WASDP]$/.test(key)
    ) {
      advice('Reserved control. Try a letter, number, Shift, Space or mouse button.')
      return true
    } else {
      slots[listening].key = key
      listening = -1
    }
    render()
    return true
  }
}
