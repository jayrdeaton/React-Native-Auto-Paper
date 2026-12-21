import { getOklch } from './getOklch'

// OKLCH chroma (0 for a pure gray, see getOklch). Of the pickers' own swatches Brown, Taupe and Blue Grey are under this
// (0.036 to 0.053), and the next grayest, Teal, is 0.107.
const MIN_CHROMA = 0.08

// Whether a color reads as a gray: too little color in it to have a hue of its own to build a palette on. False for a
// color it can't read, as isDarkColor is.
export const isGrayColor = (value: string): boolean => {
  const oklch = getOklch(value)
  return !!oklch && oklch.c < MIN_CHROMA
}

export default isGrayColor
