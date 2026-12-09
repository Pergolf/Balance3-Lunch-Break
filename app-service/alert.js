import { notify } from '@zos/notification'
import {
  Vibrator, VIBRATOR_SCENE_DURATION_LONG, VIBRATOR_SCENE_STRONG_REMINDER
} from '@zos/sensor'
import { readSession } from '../lib/storage'
import { getAlerts, getPendingAlert } from '../lib/timing'

AppService({
  onInit(params) {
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

    const final = alert.at === session.end
    const total = (session.end - session.start) / 60000
    const lastStage = session.stages.some(stage => stage.at === session.end)
    const progress = alert.elapsed + ' min trascorsi · ' + (total - alert.elapsed) + ' min rimasti'
    notify({
      title: final ? "Time’s up!" : 'Lunch Break · Sveglia ' + alert.number,
      content: final ? (lastStage ? 'Ultima tappa e pausa concluse.' : 'Pausa pranzo terminata.') : progress,
      actions: [{ text: 'Apri avviso', file: 'page/index' }],
      vibrate: 5
    })

    try {
      const vibrator = new Vibrator()
      vibrator.start({
        mode: final ? VIBRATOR_SCENE_DURATION_LONG : VIBRATOR_SCENE_STRONG_REMINDER
      })
    } catch (error) {
      // The notification retains its own vibration if direct motor control is unavailable.
      console.log('Lunch Break: vibrazione diretta non disponibile', error)
    }
  }
})
