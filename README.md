# @rific/auto-paper

Adaptive theming for [`react-native-paper`](https://callstack.github.io/react-native-paper/). Give it one color and an appearance setting, and it generates an MD3 palette and handles light/dark/system mode automatically.

**[Live demo](https://rific.jaydeaton.com/demos/auto-paper)**

## Features

- Color harmony palette from a single seed color (primary → secondary → tertiary), with 6 harmony modes available, defaulting to `split-complementary`
- Or supply an explicit `{ primary, secondary, tertiary }` triad directly, bypassing harmony math entirely
- `getThirdColor(colorA, colorB)` derives a third color maximally distinct in hue from two arbitrary inputs, handy for pairing with the explicit triad above when you have two colors and need a third that won't clash with either
- System/light/dark appearance with live updates via `Appearance` API
- Tinted surface, surfaceVariant, outline, and elevation levels derived from the seed
- Fixed `success`/`warning`/`danger` semantic color roles (each with `on*`/`*Container` variants) alongside MD3's built-in `error`
- App-wide `fontFamily` override, applied across every Paper typography variant in one prop
- Optional Redux slice for wiring appearance and color into your store
- Wrapper components (`Appbar`, `AppearancePicker`, `AutoAppearancePicker`, `AutoPalettePicker`, `BlurView`, `BottomNavigation`, `Button`, `Chip`, `ColorPicker`, `Dialog`, `FAB`, `HarmonyPicker`, `IconButton`, `Menu`, `PalettePicker`, `TextInput`) with prop defaults via context
- All color utilities exported for standalone use

## Installation

```bash
npm install @rific/auto-paper
```

Required peer dependencies:

```bash
npm install @rific/core react-native-paper react-native-safe-area-context
```

Optional peer dependencies:

```bash
npm install expo-blur                             # frosted-glass BlurView
npm install expo-navigation-bar                   # (>= 56.0.0, SDK 54+) auto-syncs Android nav bar icon style to the theme when BottomNavigation is mounted
```

These integrations are opt-in: pass them to `Provider` (`expoBlur`, `navigationBar`, and `reanimated` - see the prop table below), and the relevant wrappers pick them up automatically. Omit them and you still get working fallbacks: `BlurView` renders its solid (non-blur) look, `BottomNavigation` simply skips nav-bar syncing, and `Dialog` treats `animatedStyle` as a no-op unless a reanimated module is injected.

The exported Redux slice has no dependency on `@reduxjs/toolkit`: it works with RTK stores, vanilla Redux, or no Redux at all.

## Usage

### Provider (simplest)

```tsx
import { Provider as AutoPaperProvider } from '@rific/auto-paper'

export default function App() {
  return (
    <AutoPaperProvider initialValue={{ appearance: 'system', color: '#6750a4' }}>
      {/* your app */}
    </AutoPaperProvider>
  )
}
```

`Provider` renders `null` on the first render while the theme computes, then wraps your app in `PaperProvider` with the computed theme, a matching `StatusBar`, and a background `View`. Use `onReady` to hook into that moment, e.g. to dismiss a splash screen:

```tsx
<AutoPaperProvider initialValue={{ appearance: 'system', color: '#6750a4' }} onReady={SplashScreen.hideAsync}>
  {/* your app */}
</AutoPaperProvider>
```

Pass `fontFamily` to reskin every Paper component's text to a custom typeface app-wide, instead of passing `fontFamily` to each individual `Text`/`TextInput`/`Button` yourself:

```tsx
<AutoPaperProvider initialValue={{ appearance: 'system', color: '#6750a4' }} fontFamily='Menlo'>
  {/* your app */}
</AutoPaperProvider>
```

Update theme settings from anywhere inside the tree using `useThemeSettings`:

```tsx
import { useThemeSettings } from '@rific/auto-paper'

function SettingsScreen() {
  const { settings, set } = useThemeSettings()
  return (
    <>
      <Button onPress={() => set({ appearance: 'dark' })}>Dark mode</Button>
      <Button onPress={() => set({ color: '#e91e63' })}>Change color</Button>
    </>
  )
}
```

### Choosing a color harmony

The `harmony` prop controls how secondary and tertiary colors are derived from your seed. The default is `split-complementary`, which works well for most apps: it keeps secondary and tertiary close together in hue so they feel like a family of accents rather than three competing dominant colors.

```tsx
<AutoPaperProvider initialValue={{ appearance: 'system', color: '#6750a4', harmony: 'split-complementary' }}>
```

| Harmony | Offsets | Character |
|---|---|---|
| `split-complementary` *(default)* | 0°, +150°, +210° | Harmonious contrast: flanks the complement by ±30° |
| `triadic` | 0°, +120°, +240° | Equilateral: maximum variety, three equal-weight colors |
| `analogous` | 0°, +30°, +60° | Cohesive, natural: neighboring hues |
| `square` | 0°, +90°, +270° | Balanced, structured: right-angle symmetry |
| `complementary` | 0°, +90°, +180° | Bold: accent at 90° plus true opposite |
| `double-split` | 0°, +30°, +330° | Tight: flanks the primary by ±30° |

### Grays

A harmony turns the seed's hue, and a gray has none to turn: Brown, Taupe or Blue Grey as a seed gives a theme of three grays. Where people pick their own color, give `getTriadicPalette` a third argument, the color whose secondary and tertiary a gray should take (your app's default, usually), and pass the result as an explicit triad (below). A gray keeps its own color as the primary, and any other color's palette is the same with or without it.

```tsx
import { getTriadicPalette } from '@rific/auto-paper'

const DEFAULT_COLOR = '#4caf50'

set({ color: getTriadicPalette(picked, 'split-complementary', DEFAULT_COLOR) })
```

`isGrayColor(color)` says which colors those are (an OKLCH chroma under 0.08). `Provider`, `useComputedTheme` and the pickers' previews don't do this for a plain seed string: it's opt-in.

### Explicit triad (bypassing harmony)

Instead of a single seed color, `color` also accepts a `{ primary, secondary, tertiary }` object (`TriadicPalette`). Each field is assigned directly, through `getColorRoles`, with no hue math, and `harmony` is ignored entirely. Useful whenever you already have three colors that matter individually, rather than one seed to expand.

```tsx
<AutoPaperProvider
  initialValue={{
    appearance: 'system',
    color: { primary: '#e53935', secondary: '#1e88e5', tertiary: '#43a047' }
  }}
>
```

A common case is deriving the third color from two you already have: any two arbitrary colors, from user picks to brand colors to data-driven values.

```tsx
import { getThirdColor, Provider as AutoPaperProvider } from '@rific/auto-paper'

const colorA = '#e53935'
const colorB = '#1e88e5'

<AutoPaperProvider
  initialValue={{
    color: {
      primary: colorA,
      secondary: colorB,
      tertiary: getThirdColor(colorA, colorB) // → '#59e52a'
    }
  }}
>
```

### With component defaults

Pass a `defaults` object to `Provider` to set prop defaults for any of the included wrapper components. Each component merges defaults under its own props, so per-instance props always win:

```tsx
import { Button, Chip, Provider as AutoPaperProvider } from '@rific/auto-paper'

<AutoPaperProvider
  initialValue={{ appearance: 'system', color: '#6750a4' }}
  defaults={{
    AppbarHeader: { elevated: true },
    BottomNavigation: { labeled: false },
    Button: { mode: 'contained' },
    Chip: { compact: true },
  }}
>
  <Button>Save</Button>       {/* mode="contained" from defaults */}
  <Button mode="text">Cancel</Button>  {/* overrides default */}
  <Chip>Tag</Chip>            {/* compact=true from defaults */}
</AutoPaperProvider>
```

Available wrapper components: `Appbar`, `AppearancePicker`, `BlurView`, `BottomNavigation`, `Button`, `Chip`, `ColorPicker`, `Dialog`, `FAB`, `HarmonyPicker`, `IconButton`, `Menu`, `PalettePicker`, `TextInput`. Each is a thin wrapper around the matching `react-native-paper` component and accepts the same props.

### With Redux

The package exports an optional Redux slice. Use `createThemeReducer` to register it in your store with a custom initial color:

```ts
// store.ts
import { createThemeReducer, themeActions } from '@rific/auto-paper'

export const store = configureStore({
  reducer: {
    theme: createThemeReducer({ color: '#4caf50' }),
    // ...
  }
})
```

Then read from the store and pass into `Provider`:

```tsx
// App.tsx
import { useSelector } from 'react-redux'
import { Provider as AutoPaperProvider } from '@rific/auto-paper'

export default function App() {
  const { appearance, color } = useSelector((state: RootState) => state.theme)
  return (
    <AutoPaperProvider initialValue={{ appearance, color }} onReady={SplashScreen.hideAsync}>
      {/* your app */}
    </AutoPaperProvider>
  )
}
```

```tsx
// SettingsScreen.tsx
import { themeActions } from '@rific/auto-paper'
import { useDispatch } from 'react-redux'

dispatch(themeActions.setColor('#e91e63'))
dispatch(themeActions.setAppearance('dark'))
```

Dispatching `themeActions` from anywhere in the app reaches the Provider because `initialValue` is live after mount: the Provider adopts any value that changes. That needs @rific/core 0.3.0 or later. With @rific/core 0.2.1 or older, `initialValue` is only read at mount, so write through the Provider's own setters instead.

The `App.tsx` example above hand-builds the `initialValue`/`onReady` prop pair inline. Once you also need `onChange` wired back to `dispatch`, reach for `useThemeBridgeProps` instead of re-deriving that same three-field object by hand: it takes your already-resolved `settings`/`onChange`/`onReady` and reshapes them into the exact, memoized prop bag `Provider` expects.

```tsx
// Theme.tsx
import { Provider as AutoPaperProvider, useThemeBridgeProps } from '@rific/auto-paper'
import { useCallback } from 'react'
import { shallowEqual, useDispatch, useSelector } from 'react-redux'

export function Theme({ children }: { children: React.ReactNode }) {
  const settings = useSelector((state: RootState) => state.theme, shallowEqual)
  const dispatch = useDispatch()
  const onChange = useCallback((next: ThemeSettings) => dispatch(themeActions.initialize(next)), [dispatch])
  const bridgeProps = useThemeBridgeProps({ initialValue: settings, onChange, onReady: SplashScreen.hideAsync })

  return <AutoPaperProvider {...bridgeProps}>{children}</AutoPaperProvider>
}
```

Keep the scope honest: this only replaces the final `<Provider initialValue={...} onChange={...} onReady={...}>` prop list with `<Provider {...bridgeProps}>`. It doesn't do the `useSelector`/`useDispatch` wiring above it - that's still yours to write, since `RootState`'s shape is app-local and this package has no opinion on it (or on state management being Redux at all; `useThemeBridgeProps` takes plain values and callbacks, not a `dispatch` function).

### With `useComputedTheme`

Use the hook directly when you need to extend the theme before passing it to `PaperProvider`, for example to merge in a navigation theme or add custom color keys:

```tsx
import { useComputedTheme } from '@rific/auto-paper'
import { DarkTheme, DefaultTheme, ThemeProvider as NavThemeProvider } from '@react-navigation/native'
import { Provider as PaperProvider } from 'react-native-paper'

export default function App() {
  const theme = useComputedTheme('system', '#6750a4')
  if (!theme) return null

  const navTheme = {
    ...(theme.dark ? DarkTheme : DefaultTheme),
    colors: {
      ...(theme.dark ? DarkTheme : DefaultTheme).colors,
      background: theme.colors.background,
      card: theme.colors.background
    }
  }

  return (
    <NavThemeProvider value={navTheme}>
      <PaperProvider theme={theme}>
        {/* your app */}
      </PaperProvider>
    </NavThemeProvider>
  )
}
```

## API

### `Provider`

| Prop | Type | Description |
|---|---|---|
| `initialValue` | `Partial<ThemeSettings>` | Initial theme settings: `appearance`, `color`, `harmony`, `blur`, `blurTint`. Defaults from `defaultThemeSettings` fill any omitted fields. |
| `onChange` | `(settings: ThemeSettings) => void` | Called whenever settings change via `useThemeSettings().set()` |
| `children` | `ReactNode` | |
| `defaults` | `PaperDefaults` | Prop defaults for wrapper components (see below) |
| `expoBlur` | `ExpoBlurModule` | Injects `expo-blur` (`import * as ExpoBlur from 'expo-blur'`) so `<BlurView>` renders the real frosted-glass effect. Omit to always render its solid fallback. On Android, expo-blur only blurs when given a `blurTarget` and a `blurMethod` (`'dimezisBlurView'`, or `'dimezisBlurViewSdk31Plus'` on API 31+); without both, `<BlurView>` renders the solid fallback there too, rather than expo-blur's unblurred translucent tint. |
| `fontFamily` | `string` | Applied to every Paper typography variant (`bodyLarge`, `headlineMedium`, `labelSmall`, ...) via `configureFonts`'s flat-config mode - each variant keeps its own MD3 fontSize/lineHeight/weight, only fontFamily changes. Omit to keep each platform's system font. |
| `navigationBar` | `ExpoNavigationBarModule` | Injects `expo-navigation-bar` (`import * as ExpoNavigationBar from 'expo-navigation-bar'`) so the Android nav bar icon style auto-syncs with the theme while a `BottomNavigation` is mounted. Omit (and don't pass `onNavBarChange`) to skip nav bar syncing entirely. |
| `onNavBarChange` | `(color: string, dark: boolean) => void` | Overrides the built-in nav bar sync: called on Android when the theme changes while a `BottomNavigation` is mounted, instead of the automatic `navigationBar`-driven icon-style sync |
| `onReady` | `() => void` | Called once when the theme first resolves |
| `paletteTone` | `PaletteTone` | Maps each palette color (primary, secondary and tertiary, after the harmony rotation) to the color the theme uses, given the resolved appearance: `(color, dark) => string`. Everything else (roles, containers, outline, surfaces) derives from the toned palette, the stored seed stays the player's raw pick, and `AutoPalettePicker` previews its swatches through the same tone. Signal colors (success, warning, danger, error) are never toned. Must be referentially stable (a module-level function). `getChalkboardColor` is one (marker in light mode, chalk in dark), and `readableTone` (0.21.0+) another: a pick too pale to read as text comes darker in light mode, and one too deep comes lighter in dark mode. Omit for the untoned palette. |
| `pressables` | `Pressables` | (0.21.0+) The controls this package draws its presses with, in place of Paper's and React Native's: any of `Button`, `Chip`, `FAB`, `IconButton`, `SegmentedButtons`, `TouchableOpacity` and `TouchableRipple`. Pass `@rific/feedback-press`'s so the pickers and buttons here click and buzz like the rest of the app, see [Press feedback](#press-feedback). Must be referentially stable (a module-level constant). |
| `reanimated` | `ReanimatedModule` | Injects `react-native-reanimated` (for example `import Reanimated from 'react-native-reanimated'`) so `<Dialog animatedStyle={...}>` can animate its card on the UI thread. Omit to keep `animatedStyle` as a no-op. |
| `statusBar` | `boolean` | Renders React Native's `StatusBar`, styled from the theme (here and in `Appbar.Header`). Default `true`. Pass `false` when the app sets the status bar per screen instead (react-native-screens' `statusBarStyle`/`statusBarHidden` screen options, which need `UIViewControllerBasedStatusBarAppearance` on): there a React Native `StatusBar` logs an error. An app linked against the iOS 27 SDK can't set the status bar app-wide at all, which is the only way that component works on iOS, so per-screen options are the way to style it there. |
| `statusBarProps` | `StatusBarProps` | Spread over the auto-derived `StatusBar` defaults (ignored when `statusBar` is `false`) |
| `style` | `StyleProp<ViewStyle>` | Applied to the wrapper `View` |
| `surfaces` | `Surfaces` | (0.19.0+) The app's own surface colors in place of Material's near white and near black: `{ light?: SurfaceColors, dark?: SurfaceColors }`, each a `surface` (every card, dialog, sheet and menu), an `onSurface` (its text and icons) and an `onSurfaceVariant` (the quieter ones). The containers, `surfaceVariant`, elevation levels, `outlineVariant` and the disabled pair are derived from them; `background` isn't. The text colors are used as given, so check they read on their surface with `getContrastRatio`. Must be referentially stable (a module-level constant). Either appearance can be left out to keep Material's. See "Your own surfaces". |

#### Press feedback

Every press this package draws goes through Paper or React Native, so on its own it gives no sound or haptic. Hand `Provider` a set of controls that do, and `Button`, `Chip`, `FAB`, `IconButton`, and the triggers, swatches and segments of `ColorPicker`, `PalettePicker`, `HarmonyPicker` and `AppearancePicker` are drawn with them. The names are [`@rific/feedback-press`](https://www.npmjs.com/package/@rific/feedback-press)'s:

```tsx
import { Provider } from '@rific/auto-paper'
import { Button, Chip, FAB, FeedbackPressProvider, IconButton, SegmentedButtons, TouchableOpacity, TouchableRipple } from '@rific/feedback-press'

const pressables = { Button, Chip, FAB, IconButton, SegmentedButtons, TouchableOpacity, TouchableRipple }

<FeedbackPressProvider paper={RNPaper}>
  <Provider pressables={pressables}>{children}</Provider>
</FeedbackPressProvider>
```

- **Keep `FeedbackPressProvider` above `Provider`.** A dialog's content renders in `Provider`'s own portal, so a context mounted below it isn't seen there.
- **Leave any out** and that one stays Paper's or React Native's.
- **Don't build one from this package's own `Button`** (or `Chip`, `FAB`, `IconButton`): it would draw itself forever. Paper's are what feedback-press should draw with.
- **A backdrop that only closes a dialog stays silent.** `Appbar.Action`, `Appbar.BackAction` and `Menu.Item` are Paper's own, passed through: use feedback-press's `AppbarAction` and `AppbarBackAction`, or wrap `Menu.Item` in its `withFeedback`.

`Provider` also renders its own `Portal.Host`, nested inside everything it injects, so anything rendered through `react-native-paper`'s `Portal` (this package's `Dialog`, Paper's `Menu` and `Tooltip`, or a `Modal`/`Snackbar`/anything else you wrap in `<Portal>` yourself) still sees `expoBlur`, `reanimated`, `pressables` and `defaults`. Paper's own host sits above all of those and its `Portal` only carries the theme across, so without this a portaled `Dialog` or `Menu` would silently render its solid fallback. Contexts your app provides *inside* `Provider` (a toast provider, say) are a separate matter: portal content can't see them unless you render another `<Portal.Host>` below them.

#### Your own surfaces

Material's surfaces are a neutral near white and near black. Over a background with a strong color of its own (a wooden table, a felt), give the cards and dialogs colors that belong with it:

```tsx
import { Provider, type Surfaces } from '@rific/auto-paper'

const SURFACES: Surfaces = {
  light: { surface: '#F4E8D3', onSurface: '#332214', onSurfaceVariant: '#664E38' },
  dark: { surface: '#2B1F17', onSurface: '#F5E8D4', onSurfaceVariant: '#CCB69C' }
}

<Provider surfaces={SURFACES}>{children}</Provider>
```

`ThemeSettings` fields:

| Field | Type | Default |
|---|---|---|
| `appearance` | `'system' \| 'light' \| 'dark'` | `'system'` |
| `color` | `string \| TriadicPalette` | `'#6750a4'` |
| `harmony` | `ColorHarmony` | `'split-complementary'` (ignored when `color` is a `TriadicPalette`) |
| `blur` | `boolean` | `true` |
| `blurTint` | `number` | `0.2` |

### `useThemeBridgeProps({ initialValue, onChange, onReady })`

Reshapes already-resolved values into the exact `Pick<ProviderProps, 'initialValue' | 'onChange' | 'onReady'>` shape `Provider` expects, memoized on those three fields so the returned object is referentially stable across re-renders until an input actually changes. Meant for a consuming app's own Redux-backed "Theme" component - see "With Redux" above - but takes plain values and callbacks rather than a `dispatch` function or anything Redux-specific, so it works with any state management, or none.

It only replaces the final prop list handed to `Provider`; it does not do any `useSelector`/`dispatch` wiring itself, and `onReady` is threaded through unchanged.

```ts
import { useThemeBridgeProps } from '@rific/auto-paper'

const bridgeProps = useThemeBridgeProps({ initialValue: settings, onChange, onReady })
// → { initialValue, onChange, onReady }

<Provider {...bridgeProps}>{children}</Provider>
```

### `useThemeSettings()`

Returns `{ settings: ThemeSettings, set: (patch: Partial<ThemeSettings>) => void }`. Use this hook from any component inside `Provider` to read or update the current theme settings.

The rest of what `Provider` was given can be read the same way from inside its tree, for a component of your own that should behave like this package's:

| Hook | Returns |
|---|---|
| `useReanimatedModule()` | The injected `reanimated` module, or `undefined` without one |
| `useBlurModule()` | The injected `expoBlur` module, or `undefined` (what `BlurView` checks before it blurs) |
| `usePaletteTone()` | The `paletteTone` function, or `undefined` for the untoned palette. `AutoPalettePicker` previews its swatches through it, so a swatch picker of your own can show colors the way the theme will draw them |
| `useNavBarContext()` | `{ navigationBar, onNavBarChange }`, as passed to `Provider` (what `BottomNavigation` syncs the Android nav bar with) |

`ThemeSettingsContext` is the React context `useThemeSettings()` reads, built with `@rific/core`'s `createSettingsContext`. Its value is a `ThemeSettingsContextType` (`{ settings, set }`), and `defaultThemeSettings` holds the defaults it starts from.

```tsx
import { useThemeSettings } from '@rific/auto-paper'

const { settings, set } = useThemeSettings()

set({ appearance: 'dark' })
set({ color: '#e91e63' })
set({ harmony: 'triadic' })
```

### `useComputedTheme(appearance, color, harmony?, paletteTone?, surfaces?)`

Returns `AutoPaperTheme | null`: `MD3Theme` plus `success`/`warning`/`danger` color roles (see below). `null` on the first render while the theme computes.

`color` accepts either a single seed string (expanded into `primary`/`secondary`/`tertiary` via `harmony`) or an explicit `{ primary, secondary, tertiary }` triad (`TriadicPalette`), which assigns each field directly and ignores `harmony`. Either way, the resulting `primary` also drives `outline`/`surfaceVariant`/elevation tinting.

```ts
const theme = useComputedTheme('system', '#6750a4')
const theme = useComputedTheme('system', '#6750a4', 'triadic')
const theme = useComputedTheme('system', { primary: '#e53935', secondary: '#1e88e5', tertiary: '#43a047' }) // harmony ignored
```

Alongside the standard MD3 `primary`/`secondary`/`tertiary` roles derived from the seed color, `theme.colors` also carries three fixed semantic roles, each with the usual `color`/`onColor`/`Container`/`onContainer` quadruple (`success`, `onSuccess`, `successContainer`, `onSuccessContainer`, and likewise for `warning` and `danger`):

| Role | Base color |
|---|---|
| `success` | `SEMANTIC_BASE_COLORS.success` (`#2E7D32`) |
| `warning` | `SEMANTIC_BASE_COLORS.warning` (`#A15C00`) |
| `danger` | `SEMANTIC_BASE_COLORS.danger` (`#B00020`) |

These are fixed brand colors (like MD3's own `error`, which is left untouched), not derived from the seed; only their container blending adapts to light/dark mode. `danger` is deliberately separate from `error`: `react-native-paper` components (`TextInput`'s error state, `HelperText`, `Badge`) read `colors.error`/`colors.onError` directly, so redefining `error` itself would change form-validation colors app-wide.

```ts
import { SEMANTIC_BASE_COLORS } from '@rific/auto-paper'
import type { AutoPaperTheme, SemanticColorRoles } from '@rific/auto-paper'
```

### `useAutoPaperTheme()`

A typed alternative to `react-native-paper`'s own `useTheme()` that returns `AutoPaperTheme`: the same theme, with `colors.success`/`warning`/`danger` (and their `on*`/`*Container` variants) typed in, so you get autocomplete without redeclaring the generic yourself at every call site.

```tsx
import { useAutoPaperTheme } from '@rific/auto-paper'

const { colors } = useAutoPaperTheme()

<Text style={{ color: colors.warning }}>Check your connection</Text>
```

### `AppearancePicker`

A thin wrapper around `react-native-paper`'s `SegmentedButtons` for switching between `system`/`light`/`dark` appearance.

```tsx
import { AppearancePicker, useThemeSettings } from '@rific/auto-paper'

function SettingsScreen() {
  const { settings: { appearance }, set } = useThemeSettings()
  return <AppearancePicker value={appearance} onChange={(a) => set({ appearance: a })} />
}
```

| Prop | Type | Description |
|---|---|---|
| `value` | `ThemeAppearance` | Currently selected appearance |
| `onChange` | `(appearance: ThemeAppearance) => void` | Called when a segment is tapped |
| `showLabels` | `boolean` | Set `false` for icon-only segments, useful in tight layouts where "System" would truncate. `accessibilityLabel` is always set regardless, so screen readers still announce the full word. Defaults to `true` |
| `icons` | `AppearanceIcons` | Per-value icon overrides: pass just the ones you want to change (e.g. `{ system: 'theme-light-dark' }`), merged over the defaults (`monitor` / `white-balance-sunny` / `weather-night`) |
| `segmentedButtons` | `ComponentType<AppearanceSegmentsProps>` | Draws the segments in place of `react-native-paper`'s `SegmentedButtons`, e.g. `@rific/feedback-press`'s, so a tap plays the app's press sound and haptic like its other buttons. Not needed when `Provider` has a [`pressables`](#press-feedback) with one, which this wins over. It gets `value`, `onValueChange` (typed to take a multi-select array too, which the picker ignores), `buttons` and `theme` (`{ roundness: 3.8 }`, see below) |

Paper rounds the end segments at 5 x the theme's `roundness`, 20pt by default, and at that size iOS smears a thin line across the last one. The picker passes its control a `theme` of `{ roundness: 3.8 }` in place of your theme's own `roundness`: 19pt corners, which draw clean and still look fully round. If you draw the segments yourself with Paper's `SegmentedButtons`, pass `theme` on to it, or give it one of your own. `HarmonyPicker` is rounded the same.

### `AutoAppearancePicker`

`AppearancePicker` wired straight to the `Provider`'s own `ThemeSettings` - for the common case where the appearance being edited IS the whole app's own theme. Reads/writes `useThemeSettings()` internally, so it takes neither `value` nor `onChange`; every other `AppearancePicker` prop still passes through. Reach for the plain `AppearancePicker` instead when it needs to be controlled by something other than the global theme (a local preview before committing, one-off UI unrelated to `Provider`).

```tsx
import { AutoAppearancePicker } from '@rific/auto-paper'
import { SegmentedButtons } from '@rific/feedback-press'

function SettingsScreen() {
  return <AutoAppearancePicker showLabels={false} segmentedButtons={SegmentedButtons} />
}
```

### `HarmonyPicker`

Switches between the 6 `ColorHarmony` modes (`triadic`, `split-complementary`, `analogous`, `square`, `complementary`, `double-split`) via `react-native-paper`'s `SegmentedButtons`. `PalettePicker` can embed this same picker in its own dialog instead of standing alone - see `onHarmonyChange` below.

```tsx
import { HarmonyPicker, useThemeSettings } from '@rific/auto-paper'

function SettingsScreen() {
  const { settings: { harmony }, set } = useThemeSettings()
  return <HarmonyPicker value={harmony} onChange={(h) => set({ harmony: h })} showLabels={false} />
}
```

| Prop | Type | Description |
|---|---|---|
| `value` | `ColorHarmony` | Currently selected harmony |
| `onChange` | `(harmony: ColorHarmony) => void` | Called when a segment is tapped |
| `showLabels` | `boolean` | Set `false` for icon-only segments. Also lowers Paper's default 76px-per-segment minimum width down to 0, so all 6 segments can always shrink to fit - however narrow the container, they resize down together instead of overflowing it. `accessibilityLabel` is always set regardless, so screen readers still announce the full harmony name either way. Defaults to `true` |
| `checkedColor` / `uncheckedColor` | `string` | Icon color for the checked and unchecked segments, matching Paper's own segmented-button vocabulary |
| `checkedContainerColor` / `uncheckedContainerColor` | `string` | Fill color for the checked and unchecked segments. Omit any of these four color props to fall back to Paper's default segmented-button styling |

### `Appbar`

A thin wrapper around `react-native-paper`'s `Appbar` that automatically syncs the `StatusBar` bar style to the current theme (React Native 0.88 removed `StatusBar`'s Android-only `backgroundColor`, which edge-to-edge already ignored, so 0.13.3 stopped passing it) (no `StatusBar` under `<Provider statusBar={false}>`).

```tsx
import { Appbar } from '@rific/auto-paper'

<Appbar.Header>
  <Appbar.BackAction onPress={router.back} />
  <Appbar.Content title="Settings" />
  <Appbar.Action icon="magnify" onPress={onSearch} />
</Appbar.Header>
```

`Appbar.Content`, `Appbar.Action`, and `Appbar.BackAction` are re-exported directly from `react-native-paper`. Only `Appbar.Header` is wrapped: it applies `AppbarHeader` defaults from context and renders the synced `StatusBar`.

### `BlurView`

A frosted-glass surface that follows the theme. It blurs when `blur` is true (the default) and `expoBlur` is injected into `Provider` (on Android, only with a `blurTarget` and a `blurMethod`, see the `Provider` table); otherwise it renders a solid `surface` (or `surfaceVariant`) background. `Dialog` and `Menu` use it for their surfaces, passing the ambient `settings.blur`.

```tsx
import { BlurView, useBlur } from '@rific/auto-paper'

<BlurView blur={useBlur()} elevation={2} style={{ borderRadius: 16, overflow: 'hidden' }}>
  <Text>Frosted</Text>
</BlurView>
```

| Prop | Type | Description |
|---|---|---|
| `blur` | `boolean` | Whether to blur at all (default `true`). Flipping it while mounted never remounts the children: their state, scroll position and focus survive |
| `elevation` | `0`-`5` | Tints the surface with `colors.primary` at the MD3 elevation opacity |
| `variant` | `'primary' \| 'secondary' \| 'tertiary' \| 'error' \| 'surface' \| 'surfaceVariant'` | Theme-derived tint (or, for `surfaceVariant`, the base surface color) |
| `surfaceOpacity` | `number` | How much of the surface lies over the blur, 0 to 1, in place of the frost's own wash (expo-blur's light or dark tint, up to 78% opaque on web, and `settings.blurTint` over it). The blur alone keeps what's behind it readable, so a low one shows it through clearly: a sheet of controls over a map. On iOS the blur is then the system's thinnest material (`systemUltraThinMaterial`) |
| `tintColor` / `tintOpacity` | `string` / `number` | An explicit tint overlay, overriding `variant` and `elevation` |
| `intensity`, `blurMethod`, `blurTarget`, `blurReductionFactor` | | Passed to expo-blur's `BlurView`, as in expo-blur |
| ...all `ViewProps` | | Applied to the outer `View` |

Whether or not it blurs, `BlurView` is always the same outer `View`, holding the blurTint surface layer (at `settings.blurTint`), the tint, and the children. On iOS and Android the blur is an absolutely filled expo-blur layer behind them, the same structure as expo-blur's own native `BlurView`, so (as with expo-blur) rounded corners only clip the blur when the style also sets `overflow: 'hidden'`. On web the outer `View` is itself the CSS `backdrop-filter` element, styled the way expo-blur's web `BlurView` styles its own, so an opacity animated on `BlurView` (as `Dialog` and `Menu` do on web) fades the blur correctly instead of cutting it off.

### `BottomNavigation`

A thin wrapper around `react-native-paper`'s `BottomNavigation` that keeps the Android system navigation bar icons readable: when `navigationBar` is injected into `Provider`, the icon style automatically follows the theme's darkness (edge-to-edge safe, no background color calls). Pass `onNavBarChange` to the `Provider` to take full control instead; with neither, it silently no-ops.

```tsx
import { BottomNavigation } from '@rific/auto-paper'

<BottomNavigation
  navigationState={{ index, routes }}
  onIndexChange={setIndex}
  renderScene={BottomNavigation.SceneMap({ home: HomeScreen, settings: SettingsScreen })}
/>
```

`BottomNavigation.Bar` and `BottomNavigation.SceneMap` are also available and both sync the navigation bar.

### `Chip`

A thin wrapper around `react-native-paper`'s `Chip` that adds a `variant` prop for applying theme-derived container colors.

```tsx
import { Chip } from '@rific/auto-paper'

<Chip>Default</Chip>
<Chip variant="primary">Primary</Chip>
<Chip variant="secondary">Secondary</Chip>
<Chip variant="tertiary">Tertiary</Chip>
<Chip variant="surface">Surface</Chip>
```

| Prop | Type | Description |
|---|---|---|
| `variant` | `'primary' \| 'secondary' \| 'tertiary' \| 'surface'` | Applies the matching container color as background and its `on*` counterpart as `selectedColor` |
| ...all `ChipProps` | | All props from `react-native-paper`'s `Chip` are supported |

`ChipProps` is exported from `@rific/auto-paper` and extends `react-native-paper`'s `ChipProps` with the `variant` field. Use `PaperChipProps` if you need the base paper type.

### `Dialog`

A thin wrapper around `react-native-paper`'s `Dialog` with built-in blur support and optional UI-thread animation hooks. `blur` overrides the ambient blur setting for that dialog, and `animatedStyle` can be used to animate the card wrapper when a reanimated module has been injected into `Provider`.

```tsx
import { Dialog, Provider } from '@rific/auto-paper'
import Reanimated, { useAnimatedStyle } from 'react-native-reanimated'

function SettingsDialog({ visible }: { visible: boolean }) {
  const animatedStyle = useAnimatedStyle(() => ({ opacity: 1 }))

  return (
    <Provider initialValue={{ appearance: 'system', color: '#6750a4' }} reanimated={Reanimated}>
      <Dialog visible={visible} onDismiss={() => {}} animatedStyle={animatedStyle} blur>
        {/* dialog contents */}
      </Dialog>
    </Provider>
  )
}
```

| Prop | Type | Description |
|---|---|---|
| `animation` | `'fade' \| 'slide'` | (0.21.0+) How it opens and closes. `'fade'` is the default. `'slide'` brings it up from the bottom of the window and back down, with the backdrop fading behind it, for a dialog that fills the window. Pick one per dialog: changing it while it's open remounts what's in it |
| `blur` | `boolean` | Overrides the ambient blur setting for this component's dialog |
| `animatedStyle` | `unknown` | Applied to the card's outer wrapper when a reanimated module has been injected; otherwise ignored |
| ...all `DialogProps` | | All props from `react-native-paper`'s `Dialog` are supported |

`DialogProps` is exported from `@rific/auto-paper` and extends `react-native-paper`'s `DialogProps` with the `animation`, `blur` and `animatedStyle` fields. Use `PaperDialogProps` if you need the base paper type.

### `IconButton`

A thin wrapper around `react-native-paper`'s `IconButton` that adds a `variant` prop for applying theme-derived container and icon colors.

```tsx
import { IconButton } from '@rific/auto-paper'

<IconButton icon="pencil" />
<IconButton icon="pencil" variant="primary" />
<IconButton icon="pencil" variant="secondary" />
<IconButton icon="pencil" variant="tertiary" />
<IconButton icon="pencil" variant="surface" />
```

| Prop | Type | Description |
|---|---|---|
| `variant` | `'primary' \| 'secondary' \| 'tertiary' \| 'surface'` | Sets `containerColor` and `iconColor` from the matching theme color pair |
| ...all `IconButtonProps` | | All props from `react-native-paper`'s `IconButton` are supported; explicit `containerColor` or `iconColor` override the variant |

`IconButtonProps` is exported from `@rific/auto-paper` and extends `react-native-paper`'s `IconButtonProps` with the `variant` field. Use `PaperIconButtonProps` if you need the base paper type.

### `ColorPicker`

A round swatch button that opens a dialog of seed colors to pick from.

```tsx
import { ColorPicker, useThemeSettings } from '@rific/auto-paper'

function SettingsScreen() {
  const { settings: { color }, set } = useThemeSettings()
  return <ColorPicker value={color} onChange={(c) => set({ color: c })} size={40} />
}
```

| Prop | Type | Description |
|---|---|---|
| `value` | `string` | Currently selected seed color |
| `onChange` | `(color: string) => void` | Called with the seed color when a swatch is tapped |
| `colors` | `SeedColor[]` | Swatches to offer, each `{ label, value }`. Defaults to `defaultColors` (20). Map over `defaultColors` to swap in an app's own default color, so it can be picked again |
| `size` | `number` | The trigger's diameter. Defaults to `48`. `40` matches `AppearancePicker`'s height, to share a row with it. Below 44 the trigger still takes taps out to 44pt |
| `accessibilityLabel` | `string` | What a screen reader calls the trigger, and (0.21.0+) the set of swatches it opens. Defaults to `'Color'`. Each swatch is a radio read by its own `label`, the selected one checked |
| `blur` | `boolean` | Overrides the ambient blur setting for this component's dialog |

### `PalettePicker`

Like `ColorPicker`, but each swatch (and the trigger itself) renders the seed's full triadic palette as a 3-wedge pie instead of a flat color, so you see the whole result before picking. Pass `onHarmonyChange` to fold a compact, icon-only `HarmonyPicker` row into the same dialog, above the swatch grid - every swatch's own pie reshapes live as harmony changes, so there's one place to tune both instead of two separate controls. Omit it and this renders exactly as a plain color-only picker always has.

```tsx
import { PalettePicker, useThemeSettings } from '@rific/auto-paper'

function SettingsScreen() {
  const { settings: { color, harmony }, set } = useThemeSettings()
  return <PalettePicker value={color} harmony={harmony} onChange={(c) => set({ color: c })} onHarmonyChange={(h) => set({ harmony: h })} />
}
```

| Prop | Type | Description |
|---|---|---|
| `value` | `string` | Currently selected seed color |
| `onChange` | `(color: string) => void` | Called with the seed color when a swatch is tapped |
| `harmony` | `ColorHarmony` | Harmony used to compute each swatch's preview palette. Defaults to `'split-complementary'` |
| `onHarmonyChange` | `(harmony: ColorHarmony) => void` | Opt-in: passing this renders the `HarmonyPicker` row inside the dialog. Gated on the callback itself rather than a separate boolean, so there's no way to pass one without the other |
| `weights` | `PaletteWeights` | Relative size of each wedge: `{ primary, secondary, tertiary }`. Defaults to `{ primary: 2, secondary: 1, tertiary: 1 }` (primary half the pie, secondary/tertiary a quarter each). Values are normalized, so any positive ratio works; keep each share at or under half the total so its wedge stays a single slice |
| `colors` | `SeedColor[]` | Seed color swatches to offer. Defaults to the same set as `ColorPicker` |
| `accessibilityLabel` | `string` | (0.21.0+) What a screen reader calls the trigger, and the set of swatches it opens. Defaults to `'Palette'`. Each swatch is a radio read by its own `label`, the selected one checked |
| `blur` | `boolean` | Overrides the ambient blur setting for this component's dialog |

### `AutoPalettePicker`

`PalettePicker` wired straight to the `Provider`'s own `ThemeSettings` - both color AND harmony - for the common case where the palette being edited IS the whole app's own theme. Reads/writes `useThemeSettings()` internally (narrowing `ThemeSettings.color`'s `string | TriadicPalette` down to a plain string via `resolveSeedColor`), so it takes none of `value`/`onChange`/`harmony`/`onHarmonyChange`; `weights`/`colors`/`blur`/`accessibilityLabel` still pass through. Reach for the plain `PalettePicker` instead when it needs to be controlled by something other than the global theme.

```tsx
import { AutoPalettePicker } from '@rific/auto-paper'

function SettingsScreen() {
  return <AutoPalettePicker />
}
```

### `PaperDefaults` / `usePaperDefaults`

`PaperDefaults` is the type for the `defaults` prop on `Provider`:

```ts
type PaperDefaults = {
  AppbarHeader?: Partial<AppbarHeaderProps>
  BottomNavigation?: Partial<BottomNavigationProps<BottomNavigationRoute>>
  Button?: Partial<ButtonProps>
  Chip?: Partial<ChipProps>
  FAB?: Partial<FABProps>
  IconButton?: Partial<IconButtonProps>
  TextInput?: Partial<TextInputProps>
}
```

Use `usePaperDefaults` if you need to read the defaults in a custom component:

```ts
import { usePaperDefaults } from '@rific/auto-paper'

const defaults = usePaperDefaults()
```

### `createThemeReducer(initialState?)`

Returns a Redux reducer with an optional initial state override. Useful for setting a custom default color without dispatching an action at startup.

```ts
createThemeReducer({ color: '#4caf50' })
```

### Redux exports

```ts
import { themeReducer, themeActions, selectThemeAppearance, selectThemeBlur, selectThemeColor, selectThemeHarmony } from '@rific/auto-paper'
import type { ThemeState, ThemeAppearance } from '@rific/auto-paper'
```

| Action | Payload |
|---|---|
| `initialize` | `Partial<ThemeState>` |
| `setAppearance` | `ThemeAppearance` |
| `setBlur` | `boolean` |
| `setColor` | `string \| TriadicPalette` |
| `setHarmony` | `ColorHarmony` |

Selectors accept `ThemeState` directly; compose them with your root state selector:

```ts
const appearance = useSelector((state: RootState) => selectThemeAppearance(state.theme))
```

### Color utilities

```ts
import { getTriadicPalette, getThirdColor, getBlendedColor, getColorRoles, getContrastColor, getContrastRatio, getLuminance, isDarkColor, isGrayColor, getRgb, getHex, getOklch, getOklchHex, getChalkboardColor, createChalkboardTone, getReadableColor, readableTone, getTonalColor, getTintTextColor, resolveSeedColor } from '@rific/auto-paper'
import type { ColorHarmony, TriadicPalette } from '@rific/auto-paper'

getTriadicPalette('#6750a4')                          // split-complementary (default)
getTriadicPalette('#6750a4', 'triadic')               // → { primary, secondary, tertiary }
getTriadicPalette('#6750a4', 'analogous')
getTriadicPalette('#6750a4', 'square')
getTriadicPalette('#6750a4', 'complementary')
getTriadicPalette('#6750a4', 'double-split')
getTriadicPalette('#8d7b68', 'triadic', '#4caf50')    // a gray keeps its own primary and takes the third argument's secondary and tertiary

getThirdColor('#e53935', '#1e88e5')          // → '#59e52a' (hue maximally distant from both inputs; s/l averaged from both)

getBlendedColor('#ff0000', '#0000ff', 0.5)   // → '#800080'
getColorRoles('#6750a4', '#fffbfe')          // → { color, onColor, container, onContainer }: the MD3 color/onColor/container/onContainer math, generalized (this is what useComputedTheme uses internally for every role). onColor is light while light text reads on the color at 2.5:1, dark below that
getContrastRatio('#767676', '#ffffff')       // → 4.54 (WCAG 2 contrast ratio, 1 to 21, either order)
getLuminance('#ffffff')                      // → 1 (WCAG 2 relative luminance, 0 for black)
getContrastColor('#6750a4')                  // → '#ffffff' (black/white pick for content sitting on a fully saturated fill; 0.21.1+ by getColorRoles' onColor rule, so it agrees with a button of the same color)
isDarkColor('#6750a4')                       // → true
isGrayColor('#8d7b68')                       // → true (too little color to have a hue of its own: OKLCH chroma under 0.08)
getRgb('coral')                              // → { r: 255, g: 127, b: 80 }
getHex('rgb(255, 0, 0)')                     // → '#ff0000'
getOklch('#6750a4')                          // → { l, c, h } (OKLCH: perceptual lightness 0-1, chroma, hue in degrees); null if unparseable
getOklchHex({ l: 0.5, c: 0.15, h: 300 })     // → back to hex, losing only as much chroma as it must to stay in sRGB

// Palette tones, for Provider's `paletteTone`: hue never moves, only lightness and chroma
getChalkboardColor('#e53935', false)         // → a deeper marker red (light mode)
getChalkboardColor('#e53935', true)          // → a pastel chalk red (dark mode)
const softChalk = createChalkboardTone({ chalk: { minLuminance: 0 } }) // your own tone (marker and chalk options); define it at module level so it stays referentially stable

// (0.21.0+) A theme's colors are its text too (buttons, titles, icons), and not every pick reads as text
readableTone('#fdd835', false)               // → yellow dark enough to read at 4.5:1 on the light page and its cards
readableTone('#fdd835', true)                // → '#fdd835' (reads in dark mode as it is)
getReadableColor('#fdd835', '#ffffff')       // → the same for a background of your own, only as far as 4.5:1 takes
getReadableColor('#fdd835', '#ffffff', 3)    // → for an icon, which needs only 3:1

resolveSeedColor('#6750a4')                  // → '#6750a4' (already a plain string)
resolveSeedColor({ primary: '#6750a4', secondary: '#a4916c', tertiary: '#916ca4' }) // → '#6750a4' (a ThemeSettings.color explicit triad narrows to its own primary)
```

## License

MIT

---

Made by [Infinite Token](https://www.infinitetoken.com), the team behind [Lumber](https://lumber.infinitetoken.com): end-to-end encrypted logging.
