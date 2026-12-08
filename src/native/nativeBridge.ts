import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import { SplashScreen } from '@capacitor/splash-screen'
import { StatusBar, Style } from '@capacitor/status-bar'
import type { SoundId } from '../audio/soundEngine'

export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform()
  } catch {
    return false
  }
}

export async function initNativeApp(): Promise<void> {
  if (!isNativeApp()) return
  try {
    await StatusBar.setStyle({ style: Style.Light })
    await StatusBar.hide()
  } catch {
    // StatusBar may not be supported on every runtime/simulator.
  }
  try {
    await SplashScreen.hide()
  } catch {
    // SplashScreen hide is best-effort.
  }
}

export async function triggerNativeHaptic(cue: SoundId): Promise<void> {
  if (!isNativeApp()) return
  try {
    if (cue === 'correct' || cue === 'win') {
      await Haptics.notification({ type: NotificationType.Success })
    } else if (cue === 'check') {
      await Haptics.notification({ type: NotificationType.Warning })
    } else if (cue === 'wrong') {
      await Haptics.notification({ type: NotificationType.Error })
    } else if (cue === 'capture') {
      await Haptics.impact({ style: ImpactStyle.Heavy })
    } else if (cue === 'place' || cue === 'wall' || cue === 'box' || cue === 'eat' || cue === 'countdown') {
      await Haptics.impact({ style: ImpactStyle.Medium })
    } else {
      await Haptics.impact({ style: ImpactStyle.Light })
    }
  } catch {
    // Haptics may be unavailable on iPad models without Taptic Engine or in simulators.
  }
}
