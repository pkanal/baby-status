import { describe, expect, it } from 'vitest'
import { hashPath } from './useHashRoute'

describe('hashPath', () => {
  it('reads the path after the hash', () => {
    expect(hashPath('#/join/abc')).toBe('/join/abc')
  })

  it('treats an empty or odd hash as the home path', () => {
    expect(hashPath('')).toBe('/')
    expect(hashPath('#')).toBe('/')
    expect(hashPath('#top')).toBe('/')
  })
})
