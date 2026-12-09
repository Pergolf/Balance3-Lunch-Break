import { exit } from '@zos/app-service'
import { createSysTimer, stopTimer } from '@zos/timer'
import { Vibrator, VIBRATOR_SCENE_TIMER } from '@zos/sensor'
import { sendAlert } from '../lib/alert-message'
import { readSession } from '../lib/storage'
import { getAlerts, getPendingAlert } from '../lib/timing'

const ACK_CHECK_MS = 400
let timer
let vibrator
let ringing = false
let lastAnnounced = 0

function stopMotor() {
  if (!ringing) return
  try {
    vibrator.stop()
  } finally {
    ringing = false
  }
}

function cleanup() {
  try {
    if (timer !== undefined) {
      const currentTimer = timer
      timer = undefined
      stopTimer(currentTimer)
    }
  } finally {
    stopMotor()
  }
}

function terminate() {
  try {
    cleanup()
  } finally {
    exit()
  }
}

function schedule(delay) {
  timer = createSysTimer(false, Math.max(50, delay), () => {
    timer = undefined
    sync()
  })
  if (typeof timer !== 'number' || timer < 0) {
    timer = undefined
    throw new Error('Timer di sistema non disponibile')
  }
}

function sync() {
  try {
    const session = readSession()
    const now = Date.now()
    const pending = getPendingAlert(session, now)

    if (pending) {
      if (pending.at !== lastAnnounced) {
        lastAnnounced = pending.at
        try {
          sendAlert(session, pending, 0)
        } catch (error) {
          console.log('Lunch Break: notifica non disponibile', error)
        }
      }
      if (!ringing) {
        vibrator = vibrator || new Vibrator()
        ringing = true
        vibrator.start({ mode: VIBRATOR_SCENE_TIMER })
      }
      schedule(ACK_CHECK_MS)
      return
    }

    stopMotor()
    const next = session && getAlerts(session).find(alert => alert.at > now)
    if (next) schedule(next.at - now)
    else terminate()
  } catch (error) {
    console.log('Lunch Break: servizio vibrazione non disponibile', error)
    terminate()
  }
}

AppService({
  onInit() {
    lastAnnounced = 0
    sync()
  },
  onDestroy: cleanup
})
