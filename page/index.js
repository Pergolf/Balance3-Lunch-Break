import { align, createWidget, deleteWidget, prop, text_style, widget } from '@zos/ui'
import {
  GESTURE_DOWN, GESTURE_RIGHT, GESTURE_UP, KEY_HOME,
  offDigitalCrown, offGesture, onDigitalCrown, onGesture, showToast
} from '@zos/interaction'
import { acknowledgeAlert, startSession, stopSession } from '../lib/alarms'
import { readPlan, readSession, writePlan } from '../lib/storage'
import { formatTime, getPendingAlert, getProgress, getStageOffsets, MAX_MINUTES, sumSteps } from '../lib/timing'

import { color } from '../lib/theme'
import { playAlertVibration } from '../lib/haptics'
import { startRingingService, stopRingingService } from '../lib/ring-control'
import { isRingServiceRunning } from '../lib/ring-service'

const ROWS = 3
const TOTAL = -1

let controls = []
let refresh
let plan
let session
let screen
let offset
let finished
let editor
let crownMovement = 0

function add(type, options) {
  const item = createWidget(type, options)
  controls.push(item)
  return item
}

function clear(nextScreen) {
  screen = nextScreen
  clearInterval(refresh)
  refresh = null
  for (const item of controls) deleteWidget(item)
  controls = []
  add(widget.FILL_RECT, { x: 0, y: 0, w: 480, h: 480, color: color.background })
}

function label(text, y, h, size, tint = color.main, x = 56, w = 368) {
  return add(widget.TEXT, {
    x, y, w, h, text, text_size: size, color: tint,
    align_h: align.CENTER_H, align_v: align.CENTER_V, text_style: text_style.NONE
  })
}

function button(text, x, y, w, h, action, primary = false, size = 25) {
  return add(widget.BUTTON, {
    x, y, w, h, radius: 22, text, text_size: size,
    normal_color: primary ? color.accent : color.panel,
    press_color: primary ? color.accentPressed : color.pressed,
    color: primary ? color.background : color.main, click_func: action
  })
}

function showError(message) {
  showToast({ content: message })
}

function scrollList(direction) {
  const maxOffset = Math.max(0, plan.steps.length - ROWS)
  const next = Math.min(maxOffset, Math.max(0, offset + direction))
  if (next !== offset) {
    offset = next
    renderList()
  }
}

function renderList() {
  clear('list')
  label(finished ? 'Time’s up!' : 'Lunch Break', 33, 38, 29, color.accent)
  button('Totale · ' + plan.total + ' min', 82, 77, 316, 72,
    () => openEditor(TOTAL), false, 34)

  if (plan.steps.length === 0) label('Nessuna sveglia intermedia', 203, 46, 22, color.muted)
  const offsets = getStageOffsets(plan)
  offsets.slice(offset, offset + ROWS).forEach((elapsed, row) => {
    const index = offset + row
    button('Sveglia ' + (index + 1) + ' · dopo ' + elapsed + ' min',
      71, 158 + row * 48, 338, 43, () => openEditor(index), false, 22)
  })

  if (offset > 0) button('↑', 86, 312, 51, 47, () => scrollList(-1))
  button('+ Sveglia', 145, 312, 190, 47, () => openEditor(plan.steps.length), false, 23)
  if (offset + ROWS < plan.steps.length) {
    button('↓', 343, 312, 51, 47, () => scrollList(1))
  }

  button('Avvia', 115, 370, 250, 58, () => {
    try {
      session = startSession(plan)
      startRingingService(session, true, () => {
        showError('Vibrazione continua non attiva. Avvisi brevi abilitati.')
      })
      renderSession()
    } catch (error) {
      showError(error.message)
    }
  }, true, 28)
}

function openEditor(index) {
  const isTotal = index === TOTAL
  const isNew = index === plan.steps.length
  const used = sumSteps(plan)
  const previous = isTotal ? plan.total : (plan.steps[index] || 0)
  const min = isTotal ? Math.max(1, used) : 1
  const max = isTotal ? MAX_MINUTES : plan.total - used + previous

  if (max < min) {
    showError('Aumenta la pausa o accorcia una sveglia.')
    return
  }

  editor = {
    index, isTotal, isNew, min, max,
    elapsedBefore: isTotal ? 0 : (getStageOffsets(plan)[index - 1] || 0),
    value: isNew ? Math.min(10, max) : previous
  }
  crownMovement = 0
  renderPicker()
}

function changeMinutes(delta) {
  const next = Math.min(editor.max, Math.max(editor.min, editor.value + delta))
  if (next === editor.value) return
  editor.value = next
  updatePicker()
}

function savePicker(remove = false) {
  const updated = { total: plan.total, steps: plan.steps.slice() }
  if (editor.isTotal) updated.total = editor.value
  else if (remove) updated.steps.splice(editor.index, 1)
  else updated.steps[editor.index] = editor.value

  writePlan(updated)
  plan = updated
  if (editor.isNew) offset = Math.max(0, plan.steps.length - ROWS)
  else offset = Math.min(offset, Math.max(0, plan.steps.length - ROWS))
  finished = false
  renderList()
}

function updatePicker() {
  const { value, min, max } = editor
  editor.above.setProperty(prop.TEXT, value < max ? String(value + 1) : '')
  editor.center.setProperty(prop.TEXT, value + ' min')
  editor.below.setProperty(prop.TEXT, value > min ? String(value - 1) : '')
  if (editor.when) {
    const elapsed = editor.elapsedBefore + value
    editor.when.setProperty(prop.TEXT, 'Suona dopo ' + elapsed + ' min dall’avvio')
  }
}

function renderPicker() {
  clear('picker')
  const title = editor.isTotal ? 'Pausa totale' : 'Sveglia ' + (editor.index + 1)
  label(title, 44, 44, 31, color.accent)
  editor.above = label('', 103, 44, 33, color.muted)
  editor.center = label('', 151, 77, 61)
  editor.below = label('', 235, 44, 33, color.muted)
  button('−', 61, 161, 67, 59, () => changeMinutes(-1), false, 34)
  button('+', 352, 161, 67, 59, () => changeMinutes(1), false, 34)
  button('−10', 61, 229, 67, 50, () => changeMinutes(-10), false, 24)
  button('+10', 352, 229, 67, 50, () => changeMinutes(10), false, 24)

  if (!editor.isTotal) editor.when = label('', 274, 32, 21, color.accent)
  button('Salva', 108, 309, 264, 54, () => savePicker(), true, 28)
  if (editor.isTotal) {
    button('Indietro', 108, 369, 114, 50, renderList, false, 20)
    button('Test vibrazione', 230, 369, 142, 50, () => {
      if (!playAlertVibration(true)) showError('Vibrazione diretta non disponibile.')
    }, false, 17)
  } else if (editor.isNew) {
    button('Indietro', 143, 369, 194, 50, renderList, false, 23)
  } else {
    button('Indietro', 107, 369, 129, 50, renderList, false, 21)
    button('Elimina', 244, 369, 129, 50, () => savePicker(true), false, 21)
  }
  updatePicker()
}

function renderSession() {
  const pending = getPendingAlert(session, Date.now())
  if (pending) {
    renderPending(pending)
    return
  }
  finished = Boolean(session && session.end <= Date.now())
  if (session && !finished) renderRun()
  else renderList()
}

function renderPending(alert) {
  clear('pending')
  const final = alert.at === session.end
  const sessionStart = session.start
  label('Avviso da confermare', 67, 38, 27, color.accent)
  label(final ? 'Time’s up!' : 'Sveglia ' + alert.number, 126, 67, 47)
  const detail = label('', 210, 38, 26, color.muted)
  const ringStatus = label('', 252, 29, 19, color.accent)

  button('OK, visto', 88, 300, 304, 70, () => {
    session = acknowledgeAlert(sessionStart, alert.at)
    if (session && session.acknowledgedAt === session.end) stopRingingService()
    renderSession()
  }, true, 31)

  function tick() {
    const now = Date.now()
    const newest = getPendingAlert(session, now)
    if (newest && newest.at > alert.at) {
      renderPending(newest)
      return
    }

    const text = final
      ? 'Pausa terminata'
      : formatTime(session.end - now) + ' di pausa rimanenti'
    if (text !== lastText) {
      detail.setProperty(prop.TEXT, text)
      lastText = text
    }
    const status = isRingServiceRunning() ? 'Sveglia attiva' : 'Solo richiami brevi'
    if (status !== lastStatus) {
      ringStatus.setProperty(prop.TEXT, status)
      lastStatus = status
    }
  }

  let lastText
  let lastStatus
  refresh = setInterval(tick, 500)
  tick()
}

function renderRun() {
  clear('run')
  const arc = {
    x: 43, y: 43, w: 394, h: 394, radius: 197,
    start_angle: -210, end_angle: 30, line_width: 8, color: color.panel
  }
  add(widget.ARC, arc)
  const progressArc = add(widget.ARC, { ...arc, end_angle: -209, color: color.accent })
  label('Pausa rimanente', 92, 41, 28, color.muted)
  const total = label('', 140, 101, 82, color.main, 73, 334)
  const stage = label('', 252, 42, 27, color.accent)
  let lastTime
  let lastStage
  let lastAngle
  button('Interrompi', 120, 335, 240, 62, () => {
    stopSession()
    stopRingingService()
    session = null
    renderList()
  })

  function tick() {
    const now = Date.now()
    const pending = getPendingAlert(session, now)
    if (pending) {
      renderPending(pending)
      return
    }
    const progress = getProgress(session, now)
    if (progress.remaining <= 0) {
      renderSession()
      return
    }

    const remaining = formatTime(progress.remaining)
    const next = progress.next
      ? 'Sveglia ' + progress.next.number + ' · ' + formatTime(progress.next.remaining)
      : 'Ultimo tratto'
    if (lastTime !== remaining) {
      total.setProperty(prop.TEXT, remaining)
      lastTime = remaining
    }
    if (lastStage !== next) {
      stage.setProperty(prop.TEXT, next)
      lastStage = next
    }
    const angle = -210 + Math.max(1, Math.round(240 * (1 - progress.fraction)))
    if (lastAngle !== angle) {
      progressArc.setProperty(prop.MORE, { ...arc, end_angle: angle, color: color.accent })
      lastAngle = angle
    }
  }

  refresh = setInterval(tick, 250)
  tick()
}

Page({
  build() {
    plan = readPlan()
    session = readSession()
    if (session && (session.end > Date.now() || getPendingAlert(session, Date.now()))) {
      startRingingService(session, false)
    }
    offset = 0
    onGesture(gesture => {
      if (screen === 'picker' && gesture === GESTURE_RIGHT) {
        renderList()
        return true
      }
      if (gesture !== GESTURE_UP && gesture !== GESTURE_DOWN) return false
      if (screen === 'picker') changeMinutes(gesture === GESTURE_UP ? -1 : 1)
      if (screen === 'list') scrollList(gesture === GESTURE_UP ? 1 : -1)
      return screen !== 'run'
    })
    onDigitalCrown((key, degrees) => {
      if (key !== KEY_HOME || screen === 'run') return
      crownMovement += degrees
      const step = Math.trunc(crownMovement / 15)
      if (step === 0) return
      crownMovement -= step * 15
      if (screen === 'picker') changeMinutes(-step)
      else scrollList(-step)
    })
    renderSession()
  },
  onDestroy() {
    offDigitalCrown()
    offGesture()
    clearInterval(refresh)
    refresh = null
    controls = []
  }
})
