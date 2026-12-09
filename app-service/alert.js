import { sendAlert } from '../lib/alert-message'
import { isRingServiceRunning } from '../lib/ring-service'
import { playAlertVibration } from '../lib/haptics'
import { readSession } from '../lib/storage'
import { getAlerts, getPendingAlert } from '../lib/timing'

AppService({
  onInit(params) {
    if (isRingServiceRunning()) return
    const app = getApp()
    const launch = app && app._options.globalData
    const payload = params || (launch && launch.launchParams)
    if (launch) launch.launchParams = ''
    if (!payload) return

    let request
    try {
      request = JSON.parse(payload)
    } catch (error) {
      return
    }

    const session = readSession()
    if (!session || !request || request.start !== session.start) return

    let alert
    if (request.reminder) {
      alert = getPendingAlert(session, Date.now())
      if (!alert) return
    } else {
      const now = Date.now()
      const alerts = getAlerts(session)
      const index = alerts.findIndex(item => item.at === request.at)
      if (index < 0 || request.at <= session.acknowledgedAt) return
      if (request.at < session.end && now >= session.end) return
      const newest = getPendingAlert(session, now)
      if (newest && newest.at > request.at) return
      alert = { ...alerts[index], number: index + 1 }
    }

    sendAlert(session, alert)
    playAlertVibration(alert.at === session.end)
  }
})
