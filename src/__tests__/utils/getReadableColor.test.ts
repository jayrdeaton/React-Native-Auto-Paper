import { MD3DarkTheme, MD3LightTheme } from 'react-native-paper'

import { getContrastRatio } from '../../utils/getContrastRatio'
import { getOklch } from '../../utils/getOklch'
import { getReadableColor, PAGE_COLORS, readableTone } from '../../utils/getReadableColor'

// The picker's 20 default swatches, Material's purple, and a near-black and a near-white.
const SEEDS = ['#f44336', '#ff5722', '#ff6d00', '#ff9800', '#fdd835', '#8bc34a', '#4caf50', '#009688', '#00bcd4', '#03a9f4', '#2196f3', '#3f51b5', '#673ab7', '#9c27b0', '#d500f9', '#ec407a', '#e91e63', '#795548', '#8d7b68', '#607d8b', '#6750a4', '#111111', '#f5f5f5']
const hueDistance = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b))

describe('getReadableColor', () => {
  it('leaves a color that already reads as it is', () => {
    expect(getReadableColor('#6750a4', '#ffffff')).toBe('#6750a4')
    expect(getReadableColor('#fdd835', '#000000')).toBe('#fdd835')
  })

  it('goes darker on a light background and lighter on a dark one, only as far as it takes', () => {
    for (const [color, background] of [
      ['#fdd835', '#ffffff'],
      ['#3f51b5', '#1c1b1f']
    ]) {
      const ratio = getContrastRatio(getReadableColor(color, background), background)
      expect(ratio).toBeGreaterThanOrEqual(4.5)
      expect(ratio).toBeLessThan(4.7)
    }
  })

  it('takes a contrast of its own, 3:1 for an icon', () => {
    const icon = getContrastRatio(getReadableColor('#fdd835', '#ffffff', 3), '#ffffff')
    expect(icon).toBeGreaterThanOrEqual(3)
    expect(icon).toBeLessThan(3.2)
  })

  it("hands back what it can't read as a color", () => {
    expect(getReadableColor('not a color', '#ffffff')).toBe('not a color')
  })
})

describe('readableTone', () => {
  it.each(SEEDS)('draws %s so it reads on the page and its cards, light and dark, with its hue kept', (seed) => {
    for (const dark of [false, true]) {
      const shade = readableTone(seed, dark)
      const grounds = dark ? [PAGE_COLORS.dark, MD3DarkTheme.colors.surface] : [PAGE_COLORS.light, MD3LightTheme.colors.surface]
      for (const ground of grounds) expect(getContrastRatio(shade, ground)).toBeGreaterThanOrEqual(4.5)
      const [before, after] = [getOklch(seed)!, getOklch(shade)!]
      if (before.c > 0.03 && after.c > 0.03) expect(hueDistance(before.h, after.h)).toBeLessThan(4)
    }
  })

  it('changes a color only in the mode it fails in', () => {
    expect(readableTone('#fdd835', true)).toBe('#fdd835')
    expect(readableTone('#fdd835', false)).not.toBe('#fdd835')
    expect(readableTone('#6750a4', false)).toBe('#6750a4')
    expect(readableTone('#6750a4', true)).not.toBe('#6750a4')
  })

  it('gives the same answer twice', () => {
    expect(readableTone('#ff9800', false)).toBe(readableTone('#ff9800', false))
  })
})
