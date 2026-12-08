import { triggerNativeHaptic } from '../native/nativeBridge'

type Note = readonly [frequency: number, offset: number, length: number, endFrequency?: number]
type Cue = { wave: OscillatorType; volume: number; notes: readonly Note[] }

const cues = {
  tap: { wave: 'sine', volume: 0.08, notes: [[420, 0, 0.09, 670]] },
  place: { wave: 'triangle', volume: 0.13, notes: [[393, 0, 0.16, 365]] },
  eat: { wave: 'sine', volume: 0.13, notes: [[220, 0, 0.16, 570], [659, 0.11, 0.11]] },
  wall: { wave: 'triangle', volume: 0.12, notes: [[440, 0, 0.065, 180], [552, 0.035, 0.08]] },
  box: { wave: 'sine', volume: 0.14, notes: [[523, 0, 0.13], [784, 0.09, 0.17]] },
  flip: { wave: 'triangle', volume: 0.07, notes: [[790, 0, 0.13, 280]] },
  capture: { wave: 'triangle', volume: 0.16, notes: [[392, 0, 0.09, 190], [330, 0.07, 0.12, 150]] },
  check: { wave: 'square', volume: 0.045, notes: [[554, 0, 0.07], [622, 0.1, 0.09]] },
  correct: { wave: 'sine', volume: 0.12, notes: [[523, 0, 0.1], [659, 0.07, 0.12], [784, 0.14, 0.19]] },
  wrong: { wave: 'sine', volume: 0.12, notes: [[220, 0, 0.12], [169, 0.09, 0.2, 110]] },
  turn: { wave: 'sine', volume: 0.07, notes: [[466, 0, 0.15, 524]] },
  countdown: { wave: 'triangle', volume: 0.08, notes: [[698, 0, 0.13]] },
  win: { wave: 'triangle', volume: 0.12, notes: [[523, 0, 0.15], [622, 0.085, 0.15], [784, 0.17, 0.17], [1047, 0.26, 0.3]] },
} satisfies Record<string, Cue>

export type SoundId = keyof typeof cues

export function createSoundEngine() {
  let muted = false
  let context: AudioContext | undefined
  let resuming: Promise<void> | undefined

  async function unlock(): Promise<void> {
    if (muted) return
    const Constructor = globalThis.AudioContext ?? (globalThis as typeof globalThis & {
      webkitAudioContext?: typeof AudioContext
    }).webkitAudioContext
    if (!Constructor) return

    try {
      if (!context || context.state === 'closed') context = new Constructor()
      if (context.state !== 'running') {
        resuming ??= context.resume().finally(() => { resuming = undefined })
        await resuming
      }
    } catch {
      resuming = undefined
    }
  }

  async function play(id: SoundId): Promise<void> {
    if (muted) return
    void triggerNativeHaptic(id)
    if (!context) return
    await unlock()
    if (muted || context?.state !== 'running') return
    const { wave, volume, notes }: Cue = cues[id]
    const now = context.currentTime
    try {
      for (const [frequency, offset, length, endFrequency] of notes) {
        const oscillator = context.createOscillator()
        const amplifier = context.createGain()
        const start = now + offset
        const end = start + length
        oscillator.type = wave
        oscillator.frequency.setValueAtTime(frequency, start)
        if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, end)
        amplifier.gain.setValueAtTime(0.001, start)
        amplifier.gain.exponentialRampToValueAtTime(volume, start + 0.012)
        amplifier.gain.exponentialRampToValueAtTime(0.001, end)
        oscillator.connect(amplifier)
        amplifier.connect(context.destination)
        oscillator.onended = () => {
          oscillator.disconnect()
          amplifier.disconnect()
        }
        oscillator.start(start)
        oscillator.stop(end)
      }
    } catch {
      // Sound is optional when playback is interrupted by the platform.
    }
  }

  return {
    unlock,
    play,
    setMuted(value: boolean) { muted = value },
    isMuted() { return muted },
  }
}

export const soundEngine = createSoundEngine()
