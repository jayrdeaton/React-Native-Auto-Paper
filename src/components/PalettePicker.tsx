import { useMemo, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Icon, useTheme } from 'react-native-paper'

import { useBlur } from '../BlurContext'
import { usePressables } from '../PressablesContext'
import { pressRadioOnSpace } from '../pressRadioOnSpace'
import { SWATCH_GRID_GAP, useSwatchSize } from '../useSwatchGrid'
import { getContrastColor, getSwatchRing } from '../utils/getSwatchContrast'
import type { ColorHarmony, TriadicPalette } from '../utils/getTriadicPalette'
import { getTriadicPalette } from '../utils/getTriadicPalette'
import type { SeedColor } from './ColorPicker'
import { defaultColors } from './ColorPicker'
import { Dialog } from './Dialog'
import { HarmonyPicker } from './HarmonyPicker'

const SIZE = 48

export type PaletteWeights = { primary: number; secondary: number; tertiary: number }

const defaultWeights: PaletteWeights = { primary: 2, secondary: 1, tertiary: 1 }

// Each wedge = a static right-half mask, doubly rotated: an outer spin positions the slice's
// leading edge around the circle, then an inner spin (its own share, minus 180deg) carves the
// trailing edge, together covering exactly `share` of weights' total, for any share <= 50%.
// Both rotators are sized to exactly overlap the full circle so React Native's default
// (own-center) rotation pivot is already correct; transformOrigin is intentionally avoided
// since it isn't reliably honored across RN renderers. Primary is centered at 12 o'clock,
// tertiary fills clockwise from there (bottom-right), secondary fills the remainder (bottom-left).
const buildWedges = (weights: PaletteWeights) => {
  const total = weights.primary + weights.secondary + weights.tertiary
  const primary = (weights.primary / total) * 360
  const secondary = (weights.secondary / total) * 360
  const tertiary = (weights.tertiary / total) * 360

  return [
    { key: 'primary' as const, rotate: -primary / 2, share: primary },
    { key: 'tertiary' as const, rotate: primary / 2, share: tertiary },
    { key: 'secondary' as const, rotate: primary / 2 + tertiary, share: secondary }
  ]
}

const Pie = ({ palette, weights = defaultWeights, size = SIZE }: { palette: TriadicPalette; weights?: PaletteWeights; size?: number }) => (
  <View style={[styles.pie, { borderRadius: size / 2, height: size, width: size }]}>
    {buildWedges(weights).map(({ key, rotate, share }) => (
      <View key={key} style={[styles.rotator, { transform: [{ rotate: `${rotate}deg` }] }]}>
        <View style={styles.halfMask}>
          <View style={[styles.innerRotator, { transform: [{ rotate: `${share - 180}deg` }] }]}>
            <View style={[styles.wedgeFill, { backgroundColor: palette[key] }]} />
          </View>
        </View>
      </View>
    ))}
  </View>
)

type Props = {
  value: string
  onChange: (color: string) => void
  harmony?: ColorHarmony
  // Opt-in: passing this turns on a compact, icon-only HarmonyPicker row inside the dialog, above
  // the swatch grid, so every swatch's own Pie preview reshapes live as harmony changes. Omit it
  // and this renders exactly as a plain PalettePicker always has - same trigger, same dialog,
  // harmony fixed at whatever the `harmony` prop says. Gated on the callback itself rather than a
  // separate boolean so there's no way to pass one without the other.
  onHarmonyChange?: (harmony: ColorHarmony) => void
  weights?: PaletteWeights
  colors?: SeedColor[]
  blur?: boolean
  // Opt-in: maps each wedge's color (after the harmony rotation) to what's actually drawn, so the
  // swatches preview a toned theme (see Provider's `paletteTone`; AutoPalettePicker wires it from
  // there). Display only: `value`, the check mark's match and onChange stay the raw seed hex.
  previewColor?: (color: string) => string
  // What a screen reader calls the trigger, and the set of swatches it opens. Each swatch is read by its own label
  accessibilityLabel?: string
}

export const PalettePicker = ({ value, onChange, harmony = 'split-complementary', onHarmonyChange, weights, colors = defaultColors, blur: blurProp, previewColor, accessibilityLabel = 'Palette' }: Props) => {
  const blur = useBlur(blurProp)
  const pressables = usePressables()
  const { colors: themeColors } = useTheme()
  const [open, setOpen] = useState(false)
  const { onLayout, size } = useSwatchSize(SIZE)
  // What each pie draws. The rings and check marks contrast with the drawn primary, not the raw
  // seed, since a toned swatch can be much lighter or darker than its seed.
  const shade = useMemo(
    () =>
      (palette: TriadicPalette): TriadicPalette =>
        previewColor ? { primary: previewColor(palette.primary), secondary: previewColor(palette.secondary), tertiary: previewColor(palette.tertiary) } : palette,
    [previewColor]
  )
  const triggerPalette = shade(getTriadicPalette(value, harmony))
  const swatchPalettes = useMemo(() => colors.map(({ value: hex }) => shade(getTriadicPalette(hex, harmony))), [colors, harmony, shade])

  return (
    <>
      <pressables.TouchableRipple accessibilityLabel={accessibilityLabel} accessibilityRole='button' onPress={() => setOpen(true)} style={styles.trigger} borderless>
        <View style={styles.triggerContent}>
          <Pie palette={triggerPalette} weights={weights} />
          <View pointerEvents='none' style={[styles.triggerIcon, { borderRadius: SIZE / 2 }, getSwatchRing(triggerPalette.primary, false, themeColors.outlineVariant)]}>
            <Icon source='palette' size={20} color={getContrastColor(triggerPalette.primary)} />
          </View>
        </View>
      </pressables.TouchableRipple>

      <Dialog blur={blur} visible={open} onDismiss={() => setOpen(false)}>
        <Dialog.Content>
          {onHarmonyChange && (
            <View style={styles.harmonyRow}>
              <HarmonyPicker value={harmony} onChange={onHarmonyChange} showLabels={false} />
            </View>
          )}
          <View accessibilityLabel={accessibilityLabel} accessibilityRole='radiogroup' onLayout={onLayout} style={styles.swatches} {...pressRadioOnSpace}>
            {colors.map(({ label, value: hex }, index) => (
              <pressables.TouchableOpacity
                key={hex}
                accessibilityLabel={label}
                accessibilityRole='radio'
                // Not accessibilityState, as in ColorPicker
                aria-checked={value === hex}
                onPress={() => {
                  onChange(hex)
                  setOpen(false)
                }}
                style={[styles.swatch, { height: size, width: size }]}
              >
                <Pie palette={swatchPalettes[index]} weights={weights} size={size} />
                <View pointerEvents='none' style={[styles.ring, { borderRadius: size / 2 }, getSwatchRing(swatchPalettes[index].primary, value === hex, themeColors.outlineVariant)]}>
                  {value === hex && <Icon source='check' size={20} color={getContrastColor(swatchPalettes[index].primary)} />}
                </View>
              </pressables.TouchableOpacity>
            ))}
          </View>
        </Dialog.Content>
      </Dialog>
    </>
  )
}

const styles = StyleSheet.create({
  halfMask: { height: '100%', left: '50%', overflow: 'hidden', position: 'absolute', top: 0, width: '50%' },
  harmonyRow: { marginBottom: 4 },
  innerRotator: { height: '100%', left: '-100%', overflow: 'hidden', position: 'absolute', top: 0, width: '200%' },
  pie: { overflow: 'hidden' },
  ring: { alignItems: 'center', bottom: 0, justifyContent: 'center', left: 0, position: 'absolute', right: 0, top: 0 },
  rotator: { height: '100%', left: 0, overflow: 'hidden', position: 'absolute', top: 0, width: '100%' },
  swatch: { alignItems: 'center', justifyContent: 'center' },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: SWATCH_GRID_GAP, paddingTop: 12 },
  trigger: { alignItems: 'center', alignSelf: 'flex-start', borderRadius: SIZE / 2, height: SIZE, justifyContent: 'center', width: SIZE },
  triggerContent: { height: SIZE, width: SIZE },
  triggerIcon: { alignItems: 'center', bottom: 0, justifyContent: 'center', left: 0, position: 'absolute', right: 0, top: 0 },
  wedgeFill: { height: '100%', left: '50%', position: 'absolute', top: 0, width: '50%' }
})
