import { describe, expect, it } from 'vitest'
import { soundEngine } from '../soundEngine'

describe('soundEngine', () => {
  it('handles mute/ambient toggles and playback safely in headless environments', () => {
    expect(() => {
      soundEngine.setEnabled(false)
      soundEngine.play('waxStamp')
      soundEngine.setEnabled(true)
      soundEngine.setAmbient('rain')
      soundEngine.play('reveal')
      soundEngine.setAmbient('off')
    }).not.toThrow()
  })
})
