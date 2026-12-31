import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Icon, useTheme } from 'react-native-paper'

import { useBlur } from '../BlurContext'
import { usePressables } from '../PressablesContext'
import { pressRadioOnSpace } from '../pressRadioOnSpace'
import { SWATCH_GRID_GAP, useSwatchSize } from '../useSwatchGrid'
import { getContrastColor, getSwatchRing } from '../utils/getSwatchContrast'
import { Dialog } from './Dialog'

const SIZE = 48
// Apple's smallest comfortable touch target: a trigger drawn smaller still takes taps out to this
const MIN_TOUCH = 44

export type SeedColor = { label: string; value: string }

export const defaultColors: SeedColor[] = [
  { label: 'Red', value: '#f44336' },
  { label: 'Coral', value: '#ff5722' },
  { label: 'Orange', value: '#ff6d00' },
  { label: 'Amber', value: '#ff9800' },
  { label: 'Yellow', value: '#fdd835' },
  { label: 'Lime', value: '#8bc34a' },
  { label: 'Emerald', value: '#4caf50' },
  { label: 'Teal', value: '#009688' },
  { label: 'Cyan', value: '#00bcd4' },
  { label: 'Sky', value: '#03a9f4' },
  { label: 'Blue', value: '#2196f3' },
  { label: 'Indigo', value: '#3f51b5' },
  { label: 'Deep Purple', value: '#673ab7' },
  { label: 'Violet', value: '#9c27b0' },
  { label: 'Magenta', value: '#d500f9' },
  { label: 'Pink', value: '#ec407a' },
  { label: 'Rose', value: '#e91e63' },
  { label: 'Brown', value: '#795548' },
  { label: 'Taupe', value: '#8d7b68' },
  { label: 'Blue Grey', value: '#607d8b' }
]

type Props = {
  value: string
  onChange: (color: string) => void
  colors?: SeedColor[]
  blur?: boolean
  // The trigger's diameter. 40 matches AppearancePicker's height (SegmentedButtons'), to share a row with it
  size?: number
  // What a screen reader calls the trigger, and the set of swatches it opens. Each swatch is read by its own label
  accessibilityLabel?: string
}

export const ColorPicker = ({ value, onChange, colors = defaultColors, blur: blurProp, size: triggerSize = SIZE, accessibilityLabel = 'Color' }: Props) => {
  const blur = useBlur(blurProp)
  const pressables = usePressables()
  const { colors: themeColors } = useTheme()
  const [open, setOpen] = useState(false)
  const { onLayout, size } = useSwatchSize(SIZE)
  const slop = Math.max(0, (MIN_TOUCH - triggerSize) / 2)

  return (
    <>
      <pressables.TouchableRipple accessibilityLabel={accessibilityLabel} accessibilityRole='button' hitSlop={slop || undefined} onPress={() => setOpen(true)} style={[styles.trigger, { backgroundColor: value, borderRadius: triggerSize / 2, height: triggerSize, width: triggerSize }, getSwatchRing(value, false, themeColors.outlineVariant)]} borderless>
        <Icon source='palette' size={Math.round((triggerSize * 5) / 12)} color={getContrastColor(value)} />
      </pressables.TouchableRipple>

      <Dialog blur={blur} visible={open} onDismiss={() => setOpen(false)}>
        <Dialog.Content>
          <View accessibilityLabel={accessibilityLabel} accessibilityRole='radiogroup' onLayout={onLayout} style={styles.swatches} {...pressRadioOnSpace}>
            {colors.map(({ label, value: hex }) => (
              <pressables.TouchableOpacity
                key={hex}
                accessibilityLabel={label}
                accessibilityRole='radio'
                // Not accessibilityState, which react-native-web drops. React Native reads this one too.
                aria-checked={value === hex}
                onPress={() => {
                  onChange(hex)
                  setOpen(false)
                }}
                style={[styles.swatch, { backgroundColor: hex, borderRadius: size / 2, height: size, width: size }, getSwatchRing(hex, value === hex, themeColors.outlineVariant)]}
              >
                {value === hex && <Icon source='check' size={20} color={getContrastColor(hex)} />}
              </pressables.TouchableOpacity>
            ))}
          </View>
        </Dialog.Content>
      </Dialog>
    </>
  )
}

const styles = StyleSheet.create({
  swatch: { alignItems: 'center', justifyContent: 'center' },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: SWATCH_GRID_GAP, paddingTop: 12 },
  trigger: { alignItems: 'center', alignSelf: 'flex-start', justifyContent: 'center' }
})
