import { MD3DarkTheme, MD3LightTheme } from 'react-native-paper'

import { defaultColors } from '../../components/ColorPicker'
import { getColorRoles } from '../../utils/getColorRoles'
import { getContrastRatio } from '../../utils/getContrastRatio'
import { getContrastColor, getSwatchRing } from '../../utils/getSwatchContrast'
import { isDarkColor } from '../../utils/isDarkColor'

// Only the pickers' list of swatches is wanted from ColorPicker, not the Dialog it opens them in (see ColorPicker.test.tsx).
jest.mock('../../components/Dialog', () => ({ Dialog: () => null }))

const LIGHT_OUTLINE = MD3LightTheme.colors.outlineVariant
const DARK_OUTLINE = MD3DarkTheme.colors.outlineVariant

describe('getContrastColor', () => {
  it('puts white content on dark fills and black content on light fills', () => {
    expect(getContrastColor('#000000')).toBe('#ffffff')
    expect(getContrastColor('#ffffff')).toBe('#000000')
  })

  it('handles the vivid defaults sensibly', () => {
    expect(getContrastColor('#fdd835')).toBe('#000000') // yellow
    expect(getContrastColor('#3f51b5')).toBe('#ffffff') // indigo
    expect(getContrastColor('#795548')).toBe('#ffffff') // brown
  })

  // 2026-12-31: a picked menu row in amber was white on orange, 2.2:1, where a button of the same color had dark text
  it('puts black on the light fills white fades on', () => {
    for (const hex of ['#ff9800', '#8bc34a', '#00bcd4']) expect(getContrastColor(hex)).toBe('#000000')
  })

  it.each(defaultColors.map(({ label, value }) => [label, value]))('agrees with a button of the same color, and reads on it: %s', (_label, value) => {
    const content = getContrastColor(value)
    expect(content === '#ffffff').toBe(!isDarkColor(getColorRoles(value, '#ffffff').onColor))
    expect(getContrastRatio(content, value)).toBeGreaterThanOrEqual(2.5)
  })

  it('falls back to dark content for an unparseable colour rather than throwing', () => {
    expect(getContrastColor('not-a-colour')).toBe('#000000')
  })
})

describe('getSwatchRing', () => {
  // The reported bug: white was invisible in light mode and black invisible in dark mode, because
  // an unselected swatch had no outline at all and was edgeless against a same-coloured surface.
  it('outlines an unselected swatch against the surface in both appearances', () => {
    expect(getSwatchRing('#ffffff', false, LIGHT_OUTLINE)).toEqual({ borderColor: LIGHT_OUTLINE, borderWidth: 1 })
    expect(getSwatchRing('#000000', false, DARK_OUTLINE)).toEqual({ borderColor: DARK_OUTLINE, borderWidth: 1 })
  })

  it('gives every swatch an outline, not just the problem ones', () => {
    for (const hex of ['#000000', '#ffffff', '#f44336', '#fdd835', '#607d8b']) {
      expect(getSwatchRing(hex, false, LIGHT_OUTLINE).borderWidth).toBeGreaterThan(0)
    }
  })

  // The second half of the bug: the selected ring and check mark were hardcoded white, so picking
  // white showed white-on-white and gave no feedback that anything was selected.
  it('marks the selected swatch against its own fill, so white and black both read', () => {
    expect(getSwatchRing('#ffffff', true, LIGHT_OUTLINE)).toEqual({ borderColor: '#000000', borderWidth: 3 })
    expect(getSwatchRing('#000000', true, DARK_OUTLINE)).toEqual({ borderColor: '#ffffff', borderWidth: 3 })
  })

  it('never resolves a selected ring to the swatch colour itself', () => {
    for (const hex of ['#000000', '#ffffff', '#f44336', '#fdd835', '#009688', '#607d8b']) {
      const { borderColor } = getSwatchRing(hex, true, LIGHT_OUTLINE)
      expect(borderColor.toLowerCase()).not.toBe(hex.toLowerCase())
    }
  })

  it('makes the selected ring thicker than the resting outline so selection is legible', () => {
    const resting = getSwatchRing('#f44336', false, LIGHT_OUTLINE)
    const selected = getSwatchRing('#f44336', true, LIGHT_OUTLINE)
    expect(selected.borderWidth).toBeGreaterThan(resting.borderWidth)
  })
})
