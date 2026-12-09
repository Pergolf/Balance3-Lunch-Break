import { getAllAppServices } from '@zos/app-service'

export const RING_SERVICE = 'app-service/ring'

export function isRingServiceRunning() {
  try {
    return getAllAppServices().some(file => file === RING_SERVICE || file === RING_SERVICE + '.js')
  } catch (error) {
    return false
  }
}
