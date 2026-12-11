import { Vibrator, VIBRATOR_SCENE_DURATION_LONG } from '@zos/sensor'

export function playAlertVibration(final) {
  try {
    const vibrator = new Vibrator()
    try {
      const { CONTINUOUS, PAUSE } = vibrator.getType()
      if (typeof CONTINUOUS === 'number' && typeof PAUSE === 'number') {
        const pulse = { type: CONTINUOUS, duration: final ? 850 : 700 }
        const gap = { type: PAUSE, duration: 180 }
        vibrator.start(final ? [pulse, gap, pulse, gap, pulse] : [pulse, gap, pulse])
        return true
      }
    } catch (error) {
      // Some Zepp OS runtimes only support the built-in vibration modes.
    }

    vibrator.start({ mode: VIBRATOR_SCENE_DURATION_LONG })
    return true
  } catch (error) {
    console.log('Lunch Break: vibrazione diretta non disponibile', error)
    return false
  }
}

export function startSustainedVibration(vibrator) {
  try {
    const { CONTINUOUS } = vibrator.getType()
    if (typeof CONTINUOUS === 'number') {
      vibrator.start([{ type: CONTINUOUS, duration: 3000 }])
      return 2500
    }
  } catch (error) {
    // Older runtimes can only play the built-in one-second mode.
  }

  vibrator.start({ mode: VIBRATOR_SCENE_DURATION_LONG })
  return 950
}

export function playSustainedSample() {
  try {
    startSustainedVibration(new Vibrator())
    return true
  } catch (error) {
    console.log('Lunch Break: vibrazione sostenuta non disponibile', error)
    return false
  }
}
