import { MD3DarkTheme } from 'react-native-paper'

import type { PaletteTone } from './getChalkboardColor'
import { getContrastRatio } from './getContrastRatio'
import { getOklch, getOklchHex } from './getOklch'

// WCAG AA's contrast for text
const TEXT_CONTRAST = 4.5

// The page behind every card (the theme's `background`), before any app's own.
export const PAGE_COLORS = { light: '#F0F0F0', dark: '#0F0F0F' }

// `color` where it reads as text on `background` (at `contrast`, WCAG AA's 4.5:1 unless given), else the nearest shade of
// it that does: the same hue in OKLCH, darker on a light background and lighter on a dark one, only as far as it takes.
// Anything getRgb can't read comes back unchanged.
export const getReadableColor = (color: string, background: string, contrast = TEXT_CONTRAST): string => {
  const oklch = getOklch(color)
  if (!oklch || getContrastRatio(color, background) >= contrast) return color
  // A bisection on lightness between the color, too close to the background, and black or white, as far as it goes. Each
  // step tests the hex it gives, so what comes back is a color that reads and not one rounded to just under it.
  let near = oklch.l
  let far = getContrastRatio('#000000', background) >= getContrastRatio('#ffffff', background) ? 0 : 1
  for (let i = 0; i < 20; i++) {
    const middle = (near + far) / 2
    if (getContrastRatio(getOklchHex({ ...oklch, l: middle }), background) >= contrast) far = middle
    else near = middle
  }
  return getOklchHex({ ...oklch, l: far })
}

// What each appearance's text sits on, of the page and a card, whichever is harder to read on: the gray page in light mode,
// and in dark mode the card, which is lighter than the page.
const BACKGROUNDS = { light: PAGE_COLORS.light, dark: MD3DarkTheme.colors.surface }

// Shades are a search, and a palette picker tones 60 colors a render. Bounded, as the chalkboard tone's are.
const CACHE_LIMIT = 512
const cache = new Map<string, string>()

// A ready-made PaletteTone for a theme whose colors are also its text: a pale pick (yellow) comes darker in light mode, a deep
// one (indigo) lighter in dark mode, and any that already reads as text on the page and its cards is left as it is. For
// Material's own surfaces; an app with its own `surfaces` makes a tone from getReadableColor and those.
export const readableTone: PaletteTone = (color, dark) => {
  const key = `${dark ? 'd' : 'l'}${color}`
  const cached = cache.get(key)
  if (cached !== undefined) return cached
  const result = getReadableColor(color, dark ? BACKGROUNDS.dark : BACKGROUNDS.light)
  if (cache.size >= CACHE_LIMIT) cache.clear()
  cache.set(key, result)
  return result
}

export default getReadableColor
