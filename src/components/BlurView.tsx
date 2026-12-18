import { type ComponentType, type ReactNode, type RefObject, useContext } from 'react'
import { Platform, type StyleProp, StyleSheet, View, type ViewProps, type ViewStyle } from 'react-native'
import { useTheme } from 'react-native-paper'

import { useBlurModule } from '../ThemeProvider'
import { ThemeSettingsContext } from '../ThemeSettingsContext'

// Minimal local shape of expo-blur covering only the member used below: avoids forcing
// TypeScript to resolve the optional peer's real types for consumers who never installed it.
// tint is deliberately loose (not expo-blur's real narrow BlurTint union) so the real module
// stays structurally assignable to `<Provider expoBlur={...}>` without importing its types -
// this component only ever passes it 'dark'/'light', both valid BlurTint members at runtime.
export interface ExpoBlurModule {
  BlurView: ComponentType<{
    children?: ReactNode
    style?: StyleProp<ViewStyle>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    tint?: any
    [key: string]: unknown
  }>
}

// Local mirror of expo-blur's public BlurViewProps (node_modules/expo-blur/build/BlurView.types.d.ts),
// same reason as ExpoBlurModule above: the peer's real type must never be imported unconditionally.
type ExpoBlurTint = 'light' | 'dark' | 'default' | 'extraLight' | 'regular' | 'prominent' | 'systemUltraThinMaterial' | 'systemThinMaterial' | 'systemMaterial' | 'systemThickMaterial' | 'systemChromeMaterial' | 'systemUltraThinMaterialLight' | 'systemThinMaterialLight' | 'systemMaterialLight' | 'systemThickMaterialLight' | 'systemChromeMaterialLight' | 'systemUltraThinMaterialDark' | 'systemThinMaterialDark' | 'systemMaterialDark' | 'systemThickMaterialDark' | 'systemChromeMaterialDark'
type ExpoBlurMethod = 'none' | 'dimezisBlurView' | 'dimezisBlurViewSdk31Plus'
type ExpoBlurViewProps = {
  blurMethod?: ExpoBlurMethod
  blurReductionFactor?: number
  blurTarget?: RefObject<View | null>
  experimentalBlurMethod?: ExpoBlurMethod
  intensity?: number
  tint?: ExpoBlurTint
} & ViewProps

// On Android, expo-blur only really blurs when it has both a blurTarget and a blur method
// ('dimezisBlurView', or 'dimezisBlurViewSdk31Plus' on API 31+); blurMethod defaults to 'none'.
// Otherwise it paints its tint as a flat translucent fill (roughly 0.35-0.39 alpha at the default
// intensity) with the screen showing through unblurred, so BlurView renders its solid look instead.
// Checks the blurTarget ref object, not its .current, same as expo-blur's own JS: the target view
// usually commits after this render, so .current is still null here even when wired correctly.
const blursOnAndroid = ({ blurMethod, blurTarget, experimentalBlurMethod }: ExpoBlurViewProps) => {
  const method = blurMethod ?? experimentalBlurMethod ?? 'none'
  if (!blurTarget || method === 'none') return false
  return method === 'dimezisBlurView' || Number(Platform.Version) >= 31
}

const ELEVATION_OPACITY: Record<number, number> = { 0: 0, 1: 0.05, 2: 0.08, 3: 0.11, 4: 0.12, 5: 0.14 }
const VARIANT_TINT_OPACITY = { light: 0.12, dark: 0.18 }

export type BlurViewProps = ExpoBlurViewProps & {
  blur?: boolean
  children?: ReactNode
  elevation?: 0 | 1 | 2 | 3 | 4 | 5
  style?: StyleProp<ViewStyle>
  // How much of the surface lies over the blur, 0 to 1, in place of the frost's own wash (expo-blur's light or dark
  // tint, which on web is up to 78% opaque, and settings.blurTint over it): the blur alone keeps whatever is behind
  // readable, so a low one shows it through clearly. On iOS the blur is then the system's thinnest material.
  surfaceOpacity?: number
  tintColor?: string
  tintOpacity?: number
  variant?: 'primary' | 'secondary' | 'tertiary' | 'error' | 'surface' | 'surfaceVariant'
}

// The style expo-blur's web BlurView puts on its View (getBlurStyle in its src/BlurView.web.tsx, with
// getBackgroundColor's 'dark' and 'light' tints, the only two this component uses): a CSS
// backdrop-filter plus a translucent tint, which a surfaceOpacity leaves out (`washed` false).
// On web BlurView applies it to its own View instead.
const getWebBlurStyle = (intensity: number, dark: boolean, washed: boolean) => {
  const amount = Math.min(intensity, 100)
  const filter = `saturate(180%) blur(${amount * 0.2}px)`
  return { backdropFilter: filter, backgroundColor: washed ? `rgba(${dark ? '25,25,25' : '249,249,249'},${(amount / 100) * 0.78})` : 'transparent', WebkitBackdropFilter: filter } as ViewStyle
}

export const BlurView = ({ blur = true, blurMethod, blurReductionFactor, blurTarget, children, elevation, experimentalBlurMethod, intensity, style, surfaceOpacity, tint: _tint, tintColor, tintOpacity, variant = 'surface', ...props }: BlurViewProps) => {
  const { dark, colors } = useTheme()
  const { settings } = useContext(ThemeSettingsContext)
  const expoBlur = useBlurModule()
  const surfaceColor = variant === 'surfaceVariant' ? colors.surfaceVariant : colors.surface
  const variantColor = variant === 'primary' ? colors.primary : variant === 'secondary' ? colors.secondary : variant === 'tertiary' ? colors.tertiary : variant === 'error' ? colors.error : undefined
  const resolvedTintColor = tintColor ?? variantColor ?? (elevation !== undefined ? colors.primary : undefined)
  const resolvedTintOpacity = tintOpacity ?? (tintColor ? (dark ? 0.24 : 0.16) : variantColor ? (dark ? VARIANT_TINT_OPACITY.dark : VARIANT_TINT_OPACITY.light) : elevation !== undefined ? ELEVATION_OPACITY[elevation] : 0)
  const tint = resolvedTintColor && resolvedTintOpacity > 0 ? <View style={[StyleSheet.absoluteFill, { backgroundColor: resolvedTintColor, opacity: resolvedTintOpacity }]} /> : null
  const blurProps = { blurMethod, blurReductionFactor, blurTarget, experimentalBlurMethod, intensity }
  const blurs = blur && expoBlur !== undefined && (Platform.OS !== 'android' || blursOnAndroid(blurProps))
  const web = Platform.OS === 'web'
  // The View holding the children is the same element whether or not blur applies, so flipping
  // `blur` (a Dialog or Menu following the player's live settings.blur) never remounts them: their
  // state, scroll offset, focus and ripples all survive. On iOS and Android the blur is an absoluteFill
  // layer behind everything else, the same structure as expo-blur's own native BlurView. On web it
  // can't be: Dialog and Menu fade this View's own opacity there, and an ancestor below opacity 1 cuts
  // a CSS backdrop-filter off from the page behind it, so on web this View itself is the
  // backdrop-filter element, styled the way expo-blur's web BlurView styles its own.
  const washed = surfaceOpacity === undefined
  const containerStyle = !blurs ? [{ backgroundColor: surfaceColor }, style] : web ? [style, getWebBlurStyle(intensity ?? 50, dark, washed)] : style
  const nativeTint = !washed && Platform.OS === 'ios' ? (dark ? 'systemUltraThinMaterialDark' : 'systemUltraThinMaterialLight') : dark ? 'dark' : 'light'
  return (
    <View {...props} style={containerStyle}>
      {blurs && !web ? <expoBlur.BlurView {...blurProps} style={StyleSheet.absoluteFill} tint={nativeTint} /> : null}
      {blurs ? <View style={[StyleSheet.absoluteFill, { backgroundColor: surfaceColor, opacity: surfaceOpacity ?? settings.blurTint }]} /> : null}
      {tint}
      {children}
    </View>
  )
}
