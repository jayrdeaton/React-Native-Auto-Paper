import { defaultColors } from '../../components/ColorPicker'
import { isGrayColor } from '../../utils/isGrayColor'

// Only the pickers' list of swatches is wanted from ColorPicker, not the Dialog it opens them in (see ColorPicker.test.tsx).
jest.mock('../../components/Dialog', () => ({ Dialog: () => null }))

describe('isGrayColor', () => {
  it('is true for Brown, Taupe and Blue Grey, and for no other swatch', () => {
    expect(defaultColors.filter(({ value }) => isGrayColor(value)).map(({ label }) => label)).toEqual(['Brown', 'Taupe', 'Blue Grey'])
  })

  it('is true for black, white and everything between them', () => {
    for (const color of ['#000000', '#808080', '#ffffff', 'silver', 'rgb(40, 40, 40)']) expect(isGrayColor(color)).toBe(true)
  })

  it('goes by how much color there is, not how light or dark it is', () => {
    expect(isGrayColor('navy')).toBe(false)
    expect(isGrayColor('#ffff00')).toBe(false)
  })

  it('returns false for invalid color', () => {
    expect(isGrayColor('notacolor')).toBe(false)
  })
})
