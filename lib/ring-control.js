import { queryPermission, requestPermission } from '@zos/app'
import { start, stop } from '@zos/app-service'
import { RING_SERVICE, isRingServiceRunning } from './ring-service'
import { readSession } from './storage'

const permissions = ['device:os.bg_service']
let starting = false

function hasPermission() {
  return queryPermission({ permissions })[0] === 2
}

export function startRingingService(session, requestAccess, onUnavailable) {
  if (starting || isRingServiceRunning()) return
  const startId = session.start
  let launched = false

  function unavailable() {
    starting = false
    const current = readSession()
    if (current && current.start === startId && onUnavailable) onUnavailable()
  }

  function run() {
    if (launched) return
    launched = true
    const current = readSession()
    if (!current || current.start !== startId || current.acknowledgedAt === current.end) {
      starting = false
      return
    }

    try {
      const result = start({
        file: RING_SERVICE,
        reload: true,
        complete_func({ result: started }) {
          starting = false
          if (!started && !isRingServiceRunning()) unavailable()
        }
      })
      const rejected = result === false || (typeof result === 'number' && result !== 0)
      if (rejected && !isRingServiceRunning()) unavailable()
    } catch (error) {
      unavailable()
    }
  }

  try {
    if (hasPermission()) {
      starting = true
      run()
    } else if (requestAccess) {
      starting = true
      const result = requestPermission({
        permissions,
        callback(granted) {
          if ((granted && granted[0] === 2) || hasPermission()) run()
          else unavailable()
        }
      })
      if (result === 2) run()
      else if (result !== 0) unavailable()
    }
  } catch (error) {
    unavailable()
  }
}

export function stopRingingService() {
  if (isRingServiceRunning()) stop({ file: RING_SERVICE, complete_func() {} })
}
