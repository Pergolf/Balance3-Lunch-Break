export const DEFAULT_PLAN = { total: 60, steps: [30, 10, 10] }
export const MAX_MINUTES = 599
const MINUTE = 60000

export function sumSteps(plan) {
  return plan.steps.reduce((sum, minutes) => sum + minutes, 0)
}

export function getStageOffsets(plan) {
  let elapsed = 0
  return plan.steps.map(minutes => {
    elapsed += minutes
    return elapsed
  })
}

export function buildSession(plan, now) {
  if (
    !Number.isInteger(plan.total) || plan.total < 1 || plan.total > MAX_MINUTES ||
    !plan.steps.every(minutes => Number.isInteger(minutes) && minutes > 0) ||
    sumSteps(plan) > plan.total
  ) {
    throw new Error('Durate fuori dai limiti della pausa.')
  }

  const start = Math.ceil(now / 1000) * 1000
  const end = start + plan.total * MINUTE
  const stages = getStageOffsets(plan).map(elapsed => ({
    at: start + elapsed * MINUTE,
    elapsed
  }))
  return { start, end, stages, alarmIds: [], acknowledgedAt: 0 }
}

export function getAlerts(session) {
  const alerts = session.stages.filter(stage => stage.at < session.end)
  return alerts.concat({ at: session.end, elapsed: (session.end - session.start) / MINUTE })
}

export function getPendingAlert(session, now) {
  if (!session || session.acknowledgedAt === undefined) return null
  const alerts = getAlerts(session)
  for (let index = alerts.length - 1; index >= 0; index--) {
    const alert = alerts[index]
    if (alert.at <= now && alert.at > session.acknowledgedAt) {
      return { ...alert, number: index + 1 }
    }
  }
  return null
}

export function getProgress(session, now) {
  const next = session.stages.findIndex(stage => stage.at > now)
  return {
    remaining: Math.max(0, session.end - now),
    next: next < 0 ? null : {
      number: next + 1,
      remaining: session.stages[next].at - now
    },
    fraction: Math.min(1, Math.max(0, (now - session.start) / (session.end - session.start)))
  }
}

export function formatTime(milliseconds) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000))
  const minutes = Math.floor(seconds / 60)
  return String(minutes).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0')
}
