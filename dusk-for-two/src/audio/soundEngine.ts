import type { AmbientMode } from '../types'

export type SoundCue =
  | 'tap'
  | 'paperFlip'
  | 'waxStamp'
  | 'lock'
  | 'countdown'
  | 'reveal'
  | 'sticker'
  | 'spark'
  | 'ticketTear'
  | 'softChime'

class DuskSoundEngine {
  private ctx: AudioContext | null = null
  private enabled = true
  private ambientMode: AmbientMode = 'off'
  private ambientStopper: (() => void) | null = null

  setEnabled(enabled: boolean): void {
    this.enabled = enabled
    if (!enabled) {
      this.stopAmbient()
    } else if (this.ambientMode !== 'off') {
      this.startAmbient(this.ambientMode)
    }
  }

  setAmbient(mode: AmbientMode): void {
    this.ambientMode = mode
    this.stopAmbient()
    if (this.enabled && mode !== 'off') {
      this.startAmbient(mode)
    }
  }

  getAmbient(): AmbientMode {
    return this.ambientMode
  }

  async unlock(): Promise<void> {
    const ctx = this.ensureContext()
    if (!ctx) return
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume()
      } catch {
        // Ignore resume rejection before user gesture
      }
    }
    if (this.enabled && this.ambientMode !== 'off' && !this.ambientStopper) {
      this.startAmbient(this.ambientMode)
    }
  }

  play(cue: SoundCue): void {
    if (!this.enabled) return
    const ctx = this.ensureContext()
    if (!ctx || ctx.state !== 'running') return

    const now = ctx.currentTime
    switch (cue) {
      case 'tap':
        this.tone(ctx, 520, 440, 0.06, 0.08, 'sine', now)
        break
      case 'paperFlip':
        this.noiseBurst(ctx, 0.09, 1400, 0.06, now)
        this.tone(ctx, 320, 410, 0.07, 0.03, 'triangle', now + 0.02)
        break
      case 'waxStamp':
        this.tone(ctx, 180, 92, 0.16, 0.16, 'sine', now)
        this.tone(ctx, 360, 290, 0.1, 0.05, 'triangle', now + 0.02)
        break
      case 'lock':
        this.tone(ctx, 440, 560, 0.08, 0.07, 'triangle', now)
        break
      case 'countdown':
        this.tone(ctx, 587, 587, 0.08, 0.08, 'sine', now)
        break
      case 'reveal':
        this.tone(ctx, 523.25, 523.25, 0.25, 0.09, 'sine', now)
        this.tone(ctx, 659.25, 659.25, 0.28, 0.08, 'sine', now + 0.07)
        this.tone(ctx, 783.99, 783.99, 0.36, 0.09, 'triangle', now + 0.14)
        break
      case 'sticker':
        this.tone(ctx, 620, 880, 0.11, 0.08, 'sine', now)
        break
      case 'spark':
        this.tone(ctx, 659.25, 987.77, 0.22, 0.08, 'sine', now)
        this.tone(ctx, 987.77, 1318.5, 0.26, 0.07, 'sine', now + 0.09)
        break
      case 'ticketTear':
        this.noiseBurst(ctx, 0.26, 2200, 0.11, now)
        this.tone(ctx, 420, 280, 0.14, 0.04, 'triangle', now + 0.08)
        break
      case 'softChime':
        this.tone(ctx, 587.33, 587.33, 0.35, 0.07, 'sine', now)
        this.tone(ctx, 880, 880, 0.42, 0.05, 'sine', now + 0.08)
        break
    }
  }

  dispose(): void {
    this.stopAmbient()
    if (this.ctx) {
      try {
        void this.ctx.close()
      } catch {
        // Ignore close error
      }
      this.ctx = null
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx
    if (typeof window === 'undefined') return null
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return null
    try {
      this.ctx = new AudioCtx()
      return this.ctx
    } catch {
      return null
    }
  }

  private tone(
    ctx: AudioContext,
    startHz: number,
    endHz: number,
    durationSec: number,
    peakGain: number,
    type: OscillatorType,
    at: number,
  ): void {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(startHz, at)
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endHz), at + durationSec)

    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.linearRampToValueAtTime(peakGain, at + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + durationSec)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(at)
    osc.stop(at + durationSec + 0.02)
  }

  private noiseBurst(
    ctx: AudioContext,
    durationSec: number,
    filterHz: number,
    peakGain: number,
    at: number,
  ): void {
    const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec))
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(filterHz, at)
    filter.Q.setValueAtTime(1.2, at)

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.linearRampToValueAtTime(peakGain, at + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + durationSec)

    source.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    source.start(at)
    source.stop(at + durationSec + 0.02)
  }

  private startAmbient(mode: Exclude<AmbientMode, 'off'>): void {
    const ctx = this.ensureContext()
    if (!ctx || ctx.state !== 'running') return

    const bufferSeconds = 3
    const length = Math.floor(ctx.sampleRate * bufferSeconds)
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let lastOut = 0
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1
      // Brownish/pinkish warm noise
      lastOut = (lastOut + 0.03 * white) / 1.03
      data[i] = lastOut * 2.5
      if (mode === 'fireplace' && Math.random() < 0.0018) {
        data[i] += (Math.random() * 2 - 1) * 0.35
      }
    }

    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = mode === 'rain' ? 1150 : 620

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, ctx.currentTime)
    gain.gain.linearRampToValueAtTime(mode === 'rain' ? 0.045 : 0.055, ctx.currentTime + 0.8)

    source.connect(filter)
    filter.connect(gain)
    gain.connect(ctx.destination)
    source.start()

    this.ambientStopper = () => {
      try {
        gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.25)
        setTimeout(() => {
          try {
            source.stop()
            source.disconnect()
          } catch {
            // Ignore
          }
        }, 280)
      } catch {
        // Ignore
      }
    }
  }

  private stopAmbient(): void {
    if (this.ambientStopper) {
      this.ambientStopper()
      this.ambientStopper = null
    }
  }
}

export const soundEngine = new DuskSoundEngine()
