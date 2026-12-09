import { createWidget, widget, getAppWidgetSize, setAppWidgetSize, prop } from '@zos/ui'
import { push } from '@zos/router'
import { readPlan, readSession } from '../lib/storage'
import { formatTime, getPendingAlert } from '../lib/timing'
import { color } from '../lib/theme'

let button
let refresh

function showCountdown() {
  clearInterval(refresh)
  refresh = null
  const session = readSession()
  const plan = readPlan()
  function update() {
    const now = Date.now()
    const remaining = session ? session.end - now : 0
    const pending = getPendingAlert(session, now)
    const caption = pending ? 'Avviso da vedere' : (remaining > 0 ? formatTime(remaining) : plan.total + ' min')
    button.setProperty(prop.TEXT, 'Lunch Break · ' + caption)
    if (remaining <= 0) {
      clearInterval(refresh)
      refresh = null
    }
  }
  refresh = setInterval(update, 1000)
  update()
}

AppWidget({
  build() {
    const { w } = getAppWidgetSize()
    setAppWidgetSize({ h: 128 })
    button = createWidget(widget.BUTTON, {
      x: 0, y: 0, w, h: 128, radius: 24,
      text: 'Lunch Break', text_size: 26, color: color.accent,
      normal_color: color.panel, press_color: color.pressed,
      click_func: () => push({ url: 'page/index' })
    })
    showCountdown()
  },
  onResume() {
    if (button) showCountdown()
  },
  onPause() {
    clearInterval(refresh)
    refresh = null
  },
  onDestroy() {
    clearInterval(refresh)
    refresh = null
    button = null
  }
})
