import { notify } from '@zos/notification'

export function sendAlert(session, alert, vibration = 5) {
  const final = alert.at === session.end
  const total = (session.end - session.start) / 60000
  const lastStage = session.stages.some(stage => stage.at === session.end)
  const progress = alert.elapsed + ' min trascorsi · ' + (total - alert.elapsed) + ' min rimasti'
  notify({
    title: final ? "Time’s up!" : 'Lunch Break · Sveglia ' + alert.number,
    content: final ? (lastStage ? 'Ultima tappa e pausa concluse.' : 'Pausa pranzo terminata.') : progress,
    actions: [{ text: 'Apri avviso', file: 'page/index' }],
    vibrate: vibration
  })
}
