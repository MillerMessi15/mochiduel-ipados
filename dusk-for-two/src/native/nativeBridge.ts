import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import { SplashScreen } from '@capacitor/splash-screen'
import { StatusBar, Style } from '@capacitor/status-bar'
import type { SoundCue } from '../audio/soundEngine'
import type { ThemeMode } from '../types'

export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform()
  } catch {
    return false
  }
}

export async function initNativeApp(theme: ThemeMode): Promise<void> {
  if (!isNativeApp()) return
  try {
    await StatusBar.setStyle({ style: theme === 'candlelight' ? Style.Dark : Style.Light })
    await StatusBar.hide()
  } catch {
    // StatusBar may not be supported on simulator or web.
  }
  try {
    await SplashScreen.hide()
  } catch {
    // Best-effort splash hide.
  }
}

export async function syncNativeTheme(theme: ThemeMode): Promise<void> {
  if (!isNativeApp()) return
  try {
    await StatusBar.setStyle({ style: theme === 'candlelight' ? Style.Dark : Style.Light })
  } catch {
    // Ignore
  }
}

export async function triggerNativeHaptic(cue: SoundCue): Promise<void> {
  if (!isNativeApp()) return
  try {
    if (cue === 'reveal' || cue === 'spark' || cue === 'ticketTear') {
      await Haptics.notification({ type: NotificationType.Success })
    } else if (cue === 'waxStamp') {
      await Haptics.impact({ style: ImpactStyle.Medium })
    } else {
      await Haptics.impact({ style: ImpactStyle.Light })
    }
  } catch {
    // iPad Pro 2021 has no Taptic Engine; swallow gracefully.
  }
}
