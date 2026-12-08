import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  isNativePlatform: vi.fn(() => false),
  impact: vi.fn(async () => {}),
  notification: vi.fn(async () => {}),
  setStyle: vi.fn(async () => {}),
  hideStatusBar: vi.fn(async () => {}),
  hideSplash: vi.fn(async () => {}),
}))

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: mocks.isNativePlatform },
}))
vi.mock('@capacitor/haptics', () => ({
  Haptics: { impact: mocks.impact, notification: mocks.notification },
  ImpactStyle: { Light: 'LIGHT', Medium: 'MEDIUM', Heavy: 'HEAVY' },
  NotificationType: { Success: 'SUCCESS', Warning: 'WARNING', Error: 'ERROR' },
}))
vi.mock('@capacitor/status-bar', () => ({
  StatusBar: { setStyle: mocks.setStyle, hide: mocks.hideStatusBar },
  Style: { Light: 'LIGHT', Dark: 'DARK', Default: 'DEFAULT' },
}))
vi.mock('@capacitor/splash-screen', () => ({
  SplashScreen: { hide: mocks.hideSplash },
}))

import { initNativeApp, isNativeApp, triggerNativeHaptic } from '../nativeBridge'

beforeEach(() => {
  mocks.isNativePlatform.mockReturnValue(false)
  mocks.impact.mockClear()
  mocks.notification.mockClear()
  mocks.setStyle.mockClear()
  mocks.hideStatusBar.mockClear()
  mocks.hideSplash.mockClear()
})
afterEach(() => vi.clearAllMocks())

describe('native iPadOS bridge', () => {
  it('is a safe no-op in web browser runtime', async () => {
    expect(isNativeApp()).toBe(false)
    await initNativeApp()
    await triggerNativeHaptic('tap')
    await triggerNativeHaptic('win')
    expect(mocks.hideStatusBar).not.toHaveBeenCalled()
    expect(mocks.hideSplash).not.toHaveBeenCalled()
    expect(mocks.impact).not.toHaveBeenCalled()
    expect(mocks.notification).not.toHaveBeenCalled()
  })

  it('configures status bar, hides splash, and maps cues to native haptics on iOS/iPadOS', async () => {
    mocks.isNativePlatform.mockReturnValue(true)
    expect(isNativeApp()).toBe(true)

    await initNativeApp()
    expect(mocks.setStyle).toHaveBeenCalledWith({ style: 'LIGHT' })
    expect(mocks.hideStatusBar).toHaveBeenCalledTimes(1)
    expect(mocks.hideSplash).toHaveBeenCalledTimes(1)

    await triggerNativeHaptic('tap')
    expect(mocks.impact).toHaveBeenCalledWith({ style: 'LIGHT' })

    await triggerNativeHaptic('place')
    expect(mocks.impact).toHaveBeenCalledWith({ style: 'MEDIUM' })

    await triggerNativeHaptic('capture')
    expect(mocks.impact).toHaveBeenCalledWith({ style: 'HEAVY' })

    await triggerNativeHaptic('win')
    expect(mocks.notification).toHaveBeenCalledWith({ type: 'SUCCESS' })

    await triggerNativeHaptic('check')
    expect(mocks.notification).toHaveBeenCalledWith({ type: 'WARNING' })

    await triggerNativeHaptic('wrong')
    expect(mocks.notification).toHaveBeenCalledWith({ type: 'ERROR' })
  })
})
