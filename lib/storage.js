import { LocalStorage } from '@zos/storage'
import { DEFAULT_PLAN } from './timing'

export function readSession() {
  const value = new LocalStorage().getItem('session')
  return value ? JSON.parse(value) : null
}

export function writeSession(session) {
  new LocalStorage().setItem('session', JSON.stringify(session))
}

export function readPlan() {
  const value = new LocalStorage().getItem('plan')
  return value ? JSON.parse(value) : {
    total: DEFAULT_PLAN.total,
    steps: DEFAULT_PLAN.steps.slice()
  }
}

export function writePlan(plan) {
  new LocalStorage().setItem('plan', JSON.stringify(plan))
}
