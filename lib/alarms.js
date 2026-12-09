import { cancel, set, REPEAT_MINUTE, REPEAT_ONCE } from '@zos/alarm'
import { readSession, writeSession } from './storage'
import { buildSession, getAlerts, getPendingAlert } from './timing'

export function startSession(plan) {
  const previous = readSession()
  const now = Date.now()
  if (previous && (previous.end > now || getPendingAlert(previous, now))) return previous

  const session = buildSession(plan, now)
  const alerts = getAlerts(session)
  try {
    for (const alert of alerts) {
      const id = set({
        url: 'app-service/alert',
        time: alert.at / 1000,
        param: JSON.stringify({ start: session.start, at: alert.at, elapsed: alert.elapsed }),
        repeat_type: REPEAT_ONCE,
        store: true
      })
      if (id <= 0) throw new Error('Zepp OS non ha accettato tutti gli avvisi.')
      session.alarmIds.push(id)
    }
    const firstReminder = alerts[0].at / 1000 + 30
    session.reminderId = set({
      url: 'app-service/alert',
      time: firstReminder,
      start_time: firstReminder,
      param: JSON.stringify({ start: session.start, reminder: true }),
      repeat_type: REPEAT_MINUTE,
      repeat_period: 1,
      repeat_duration: 1,
      store: true
    })
    if (session.reminderId <= 0) throw new Error('Zepp OS non ha accettato il promemoria.')
    writeSession(session)
  } catch (error) {
    for (const id of session.alarmIds) cancel(id)
    if (session.reminderId > 0) cancel(session.reminderId)
    throw error
  }
  return session
}

export function acknowledgeAlert(start, at) {
  const session = readSession()
  if (!session || session.start !== start) return session

  const now = Date.now()
  if (at <= session.acknowledgedAt || at > now) return session
  if (!getAlerts(session).some(alert => alert.at === at)) return session

  session.acknowledgedAt = at
  writeSession(session)
  if (at === session.end && session.reminderId > 0) cancel(session.reminderId)
  return session
}

export function stopSession() {
  const session = readSession()
  if (!session) return
  writeSession(null)
  if (session.reminderId > 0) cancel(session.reminderId)
  const now = Date.now()
  getAlerts(session).forEach((alert, index) => {
    if (alert.at > now) cancel(session.alarmIds[index])
  })
}
