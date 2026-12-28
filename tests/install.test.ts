import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { askToInstall, isAppleMobile, watchInstall } from '../src/install'

describe('installing the app', () => {
  it('knows an iPhone, and an iPad that presents itself as a Mac', () => {
    expect(isAppleMobile('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5)).toBe(true)
    expect(isAppleMobile('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe(true)
    expect(isAppleMobile('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe(false)
    expect(isAppleMobile('Mozilla/5.0 (Linux; Android 15; Pixel 9)', 5)).toBe(false)
  })
  describe('with a browser that can ask', () => {
    beforeEach(() => void vi.stubGlobal('window', new EventTarget()))
    afterEach(() => void vi.unstubAllGlobals())
    it('keeps the question for its own button and asks once', async () => {
      watchInstall()
      const prompt = vi.fn(async () => undefined)
      const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt })
      window.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(true)
      expect(prompt).not.toHaveBeenCalled()
      await askToInstall()
      await askToInstall()
      expect(prompt).toHaveBeenCalledTimes(1)
    })
  })
})
