import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSoundEngine, type SoundId } from '../soundEngine'

const ramp = () => ({ setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() })
const oscillator = () => ({ type: '', frequency: ramp(), connect: vi.fn(), start: vi.fn(), stop: vi.fn() })
const gain = () => ({ gain: ramp(), connect: vi.fn() })

class MockAudioContext {
  state = 'suspended'
  currentTime = 0
  destination = {}
  resume = vi.fn(async () => { this.state = 'running' })
  createOscillator = vi.fn(oscillator)
  createGain = vi.fn(gain)
}
let context: MockAudioContext
const construct = vi.fn(function () { context = new MockAudioContext(); return context })
const sounds: SoundId[] = ['tap', 'place', 'eat', 'wall', 'box', 'flip', 'capture', 'check', 'correct', 'wrong', 'turn', 'countdown', 'win']

beforeEach(() => {
  construct.mockClear()
  vi.stubGlobal('AudioContext', construct)
})
afterEach(() => vi.unstubAllGlobals())

describe('synthetic sound engine', () => {
  it('waits for unlock and resumes one shared suspended context', async () => {
    const engine = createSoundEngine()
    expect(engine.isMuted()).toBe(false)
    await engine.play('tap')
    expect(construct).not.toHaveBeenCalled()
    await engine.unlock()
    await engine.unlock()
    expect(construct).toHaveBeenCalledTimes(1)
    expect(context.resume).toHaveBeenCalledTimes(1)
  })

  it('does not create audio nodes while muted', async () => {
    const engine = createSoundEngine()
    engine.setMuted(true)
    expect(engine.isMuted()).toBe(true)
    await engine.play('tap')
    expect(construct).not.toHaveBeenCalled()
    engine.setMuted(false)
    await engine.unlock()
    engine.setMuted(true)
    await engine.play('win')
    expect(context.createOscillator).not.toHaveBeenCalled()
    expect(context.createGain).not.toHaveBeenCalled()
  })

  it.each(sounds)('schedules oscillator and envelope for %s', async (id) => {
    const engine = createSoundEngine()
    engine.setMuted(false)
    await engine.unlock()
    await engine.play(id)
    const voice = context.createOscillator.mock.results[0].value
    expect(voice.start).toHaveBeenCalled()
    expect(voice.stop).toHaveBeenCalled()
    expect(context.createGain.mock.results[0].value.gain.exponentialRampToValueAtTime).toHaveBeenCalled()
  })

  it('uses the Safari-prefixed context if the standard constructor is absent', async () => {
    vi.stubGlobal('AudioContext', undefined)
    vi.stubGlobal('webkitAudioContext', construct)
    const engine = createSoundEngine()
    engine.setMuted(false)
    await engine.unlock()
    await engine.play('tap')
    expect(construct).toHaveBeenCalledTimes(1)
  })

  it('is silent when Web Audio is unavailable', async () => {
    vi.stubGlobal('AudioContext', undefined)
    vi.stubGlobal('webkitAudioContext', undefined)
    const engine = createSoundEngine()
    engine.setMuted(false)
    await expect(engine.unlock()).resolves.toBeUndefined()
    await expect(engine.play('tap')).resolves.toBeUndefined()
  })
})
