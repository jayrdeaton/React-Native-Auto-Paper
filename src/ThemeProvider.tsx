import { createContext, type ReactNode, useContext, useEffect, useMemo, useRef } from 'react'
import { StatusBar, type StatusBarProps, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native'
import { configureFonts, Portal, Provider as PaperProvider } from 'react-native-paper'

import type { ExpoBlurModule } from './components/BlurView'
import type { ReanimatedModule } from './components/Dialog'
import type { ExpoNavigationBarModule } from './navigation-bar'
import { type PaperDefaults, PaperDefaultsContext } from './PaperDefaultsContext'
import { type Pressables, PressablesContext } from './PressablesContext'
import { type ThemeSettings, themeSettingsProvider, useThemeSettingsInternal } from './ThemeSettingsContext'
import { type Surfaces, useComputedTheme } from './useComputedTheme'
import type { PaletteTone } from './utils/getChalkboardColor'

// expo-navigation-bar/expo-blur are no longer auto-detected via require() - Metro doesn't
// rewrite a require()-in-try/catch call into its module graph inside an ESM (.mjs) build, so
// the module-level detection this package used to do silently broke as soon as consumers'
// bundlers resolved this package's ESM entry point. <Provider navigationBar={...} expoBlur={...}>
// receives the already-imported modules directly instead.
type NavBarContextType = { navigationBar?: ExpoNavigationBarModule; onNavBarChange?: (color: string, dark: boolean) => void }
const NavBarContext = createContext<NavBarContextType>({})
export const useNavBarContext = () => useContext(NavBarContext)

const BlurModuleContext = createContext<ExpoBlurModule | undefined>(undefined)
export const useBlurModule = () => useContext(BlurModuleContext)

const ReanimatedModuleContext = createContext<ReanimatedModule | undefined>(undefined)
export const useReanimatedModule = () => useContext(ReanimatedModuleContext)

// The Provider's `paletteTone`, for AutoPalettePicker to preview swatches the way the theme will draw them.
const PaletteToneContext = createContext<PaletteTone | undefined>(undefined)
export const usePaletteTone = () => useContext(PaletteToneContext)

// Whether this package's own components (Provider, Appbar.Header) render a React Native StatusBar - see `statusBar` below.
const StatusBarEnabledContext = createContext(true)
export const useStatusBarEnabled = () => useContext(StatusBarEnabledContext)

export type ProviderProps = {
  children: ReactNode
  defaults?: PaperDefaults
  /** Injects expo-blur for `<BlurView>`. Pass `import * as ExpoBlur from 'expo-blur'`; omit to always render BlurView's solid fallback. */
  expoBlur?: ExpoBlurModule
  /** Applied to every Paper typography variant (bodyLarge, headlineMedium, labelSmall, ...) via
   * `configureFonts`'s flat-config mode - each variant keeps its own MD3 fontSize/lineHeight/weight,
   * only fontFamily changes. The one-line way to reskin an app's whole text to a custom typeface,
   * instead of passing `fontFamily` to every individual Text/TextInput/Button across the app. Omit
   * to keep each platform's system font (MD3's own default). */
  fontFamily?: string
  initialValue?: Partial<ThemeSettings>
  /** Injects expo-navigation-bar so the Android nav bar icon style auto-syncs with the theme. Pass `import * as ExpoNavigationBar from 'expo-navigation-bar'`; omit (and don't pass onNavBarChange) to skip nav bar syncing entirely. */
  navigationBar?: ExpoNavigationBarModule
  onChange?: (settings: ThemeSettings) => void
  onNavBarChange?: (color: string, dark: boolean) => void
  onReady?: () => void
  /** Maps each palette color (primary, secondary and tertiary, after the harmony rotation) before the
   * theme derives anything from it, for an app that wants its whole palette toned, e.g.
   * `getChalkboardColor` (marker in light mode, chalk in dark). The stored seed stays the player's
   * raw pick, so nothing compounds on save, and `AutoPalettePicker` previews its swatches through
   * the same tone. onColor/onContainer follow the toned colors by the usual light/dark split, so a
   * tone decides their polarity: chalk's luminance floor is what gives its pastels dark text.
   * Signal colors (success, warning, danger, MD3's error) are never toned. Must be referentially stable (a module-level
   * function): the theme recomputes whenever it changes. Omit for the untoned palette. */
  paletteTone?: PaletteTone
  /** The controls this package draws its presses with (the pickers' triggers, swatches and segments, and `Button`, `Chip`,
   * `FAB` and `IconButton`), in place of Paper's and React Native's. Pass `@rific/feedback-press`'s, and a tap clicks and
   * buzzes by the app's Sound and Vibrate settings like its own buttons; `FeedbackPressProvider` must then be above this
   * one, since a dialog's content renders in this Provider's portal. Any left out stay as they were. Must be referentially
   * stable (a module-level constant). A backdrop that only closes a dialog stays silent. */
  pressables?: Pressables
  /** Injects react-native-reanimated so `<Dialog animatedStyle={...}>` (e.g. from `useAnimatedStyle()`) can animate its card on the UI thread. Pass `import Reanimated from 'react-native-reanimated'`; omit to keep Dialog's `animatedStyle` prop a no-op. */
  reanimated?: ReanimatedModule
  /** Renders React Native's `StatusBar`, styled from the theme (here and in `Appbar.Header`). Default true. Pass false
   * for an app that sets the status bar per screen instead (react-native-screens' `statusBarStyle`/`statusBarHidden`
   * screen options, with `UIViewControllerBasedStatusBarAppearance` on): there React Native's StatusBar logs an error,
   * and an app linked against the iOS 27 SDK can't set the status bar app-wide at all, which is the only way it works on iOS. */
  statusBar?: boolean
  statusBarProps?: StatusBarProps
  style?: StyleProp<ViewStyle>
  /** The app's own surface colors, light and dark, in place of Material's near white and near black: every card,
   * dialog, sheet and menu, the text on them, and what the theme derives from the surface (containers, `surfaceVariant`,
   * elevation, dividers, disabled text). For an app whose background is a color or a picture that neutral cards look
   * pasted onto (a wooden table: cream cards, walnut ones in dark). Either appearance can be left out. `background` stays
   * as it is. Check that the text pair reads on its surface (`getContrastRatio`): it's used as given. Must be
   * referentially stable (a module-level constant), as `paletteTone` must. */
  surfaces?: Surfaces
}

// createSettingsContext's generated Provider only exposes `settings` to descendants (via its
// generated useSettings()) - it can't itself also compute the theme/gate mounting on it being
// ready, since that logic needs `settings` in scope. Provider (below) is just this thin outer
// wrapper for the settings half; ThemeProviderBody (an actual descendant, reached via
// useThemeSettingsInternal()) does all the theme-computation/gating work the single combined
// component used to do directly.
export function Provider({ children, defaults, expoBlur, fontFamily, initialValue, navigationBar, onChange, onNavBarChange, onReady, paletteTone, pressables, reanimated, statusBar, statusBarProps, style, surfaces }: ProviderProps) {
  return (
    <ThemeSettingsProvider initialValue={initialValue} onChange={onChange}>
      <ThemeProviderBody defaults={defaults} expoBlur={expoBlur} fontFamily={fontFamily} navigationBar={navigationBar} onNavBarChange={onNavBarChange} onReady={onReady} paletteTone={paletteTone} pressables={pressables} reanimated={reanimated} statusBar={statusBar} statusBarProps={statusBarProps} style={style} surfaces={surfaces}>
        {children}
      </ThemeProviderBody>
    </ThemeSettingsProvider>
  )
}

const ThemeSettingsProvider = themeSettingsProvider

const NO_PRESSABLES: Pressables = {}

type ThemeProviderBodyProps = Omit<ProviderProps, 'initialValue' | 'onChange'>

function ThemeProviderBody({ children, defaults, expoBlur, fontFamily, navigationBar, onNavBarChange, onReady, paletteTone, pressables, reanimated, statusBar = true, statusBarProps, style, surfaces }: ThemeProviderBodyProps) {
  const { settings } = useThemeSettingsInternal()

  const computedTheme = useComputedTheme(settings.appearance, settings.color, settings.harmony, paletteTone, surfaces)
  // Layered on top of useComputedTheme's own output rather than folded into it - that hook only
  // ever recomputes for a color/appearance/harmony change, and fontFamily is a completely
  // independent axis; merging it there would mean either re-running the whole color computation on
  // every fontFamily change (wasteful) or threading fontFamily through as a fourth computeTheme
  // dependency for a value it never actually uses.
  const theme = useMemo(() => {
    if (!computedTheme) return null
    if (!fontFamily) return computedTheme
    return { ...computedTheme, fonts: configureFonts({ config: { fontFamily } }) }
  }, [computedTheme, fontFamily])
  const called = useRef(false)

  useEffect(() => {
    if (theme && !called.current) {
      called.current = true
      onReady?.()
    }
  }, [theme, onReady])

  if (!theme) return null

  return (
    <PaperProvider theme={theme}>
      {statusBar && <StatusBar barStyle={theme.dark ? 'light-content' : 'dark-content'} {...statusBarProps} />}
      <StatusBarEnabledContext.Provider value={statusBar}>
        <PaperDefaultsContext.Provider value={defaults ?? {}}>
          <NavBarContext.Provider value={{ navigationBar, onNavBarChange }}>
            <BlurModuleContext.Provider value={expoBlur}>
              <ReanimatedModuleContext.Provider value={reanimated}>
                <PaletteToneContext.Provider value={paletteTone}>
                  <PressablesContext.Provider value={pressables ?? NO_PRESSABLES}>
                    {/* PaperProvider's own PortalHost sits above every context provided here, and Paper's
                  Portal only carries its theme and settings across, so anything rendered through a
                  Portal (this package's Dialog, Paper's Menu and Tooltip, or anything an app wraps
                  in <Portal> itself) would otherwise lose expoBlur, reanimated, paletteTone, pressables, defaults, statusBar and the nav
                  bar hooks: Dialog/Menu's blur silently fell back to solid. This nested host is the
                  nearest one for every Portal under Provider, so their content mounts inside all of
                  these contexts instead. It wraps the styled View, not the other way round, so
                  portals still cover the full area regardless of `style`. */}
                    <Portal.Host>
                      <View style={[styles.flex, { backgroundColor: theme.colors.background }, style]}>{children}</View>
                    </Portal.Host>
                  </PressablesContext.Provider>
                </PaletteToneContext.Provider>
              </ReanimatedModuleContext.Provider>
            </BlurModuleContext.Provider>
          </NavBarContext.Provider>
        </PaperDefaultsContext.Provider>
      </StatusBarEnabledContext.Provider>
    </PaperProvider>
  )
}

const styles = StyleSheet.create({
  flex: { flex: 1 }
})
