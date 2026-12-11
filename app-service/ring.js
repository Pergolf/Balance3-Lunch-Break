import { exit } from '@zos/app-service'
import { createSysTimer, stopTimer } from '@zos/timer'
import { Vibrator } from '@zos/sensor'
import { startSustainedVibration } from '../lib/haptics'
import { sendAlert } from '../lib/alert-message'
import { readSession } from '../lib/storage'
import { getAlerts, getPendingAlert } from '../lib/timing'

const ACK_CHECK_MS = 300
let timer
let vibrator
let motorActive = false
let renewAt = 0
let lastAnnounced = 0

function stopMotor() {
  if (!motorActive) return
  motorActive = false
  vibrator.stop()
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
      if (now >= renewAt) {
        stopMotor()
        vibrator = vibrator || new Vibrator()
        renewAt = now + startSustainedVibration(vibrator)
        motorActive = true
      }
      schedule(Math.min(ACK_CHECK_MS, renewAt - now))
      return
    }

    stopMotor()
    renewAt = 0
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
    renewAt = 0
    sync()
  },
  onDestroy: cleanup
})
