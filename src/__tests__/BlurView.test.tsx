import { act, render, screen } from '@testing-library/react'
import { useEffect } from 'react'
import { Appearance, Platform, StyleSheet, View } from 'react-native'
import { MD3DarkTheme, MD3LightTheme, useTheme } from 'react-native-paper'

import { useBlur } from '../BlurContext'
import type { BlurViewProps, ExpoBlurModule } from '../components/BlurView'
import { BlurView } from '../components/BlurView'
import { Provider } from '../ThemeProvider'
import type { ThemeSettings } from '../ThemeSettingsContext'
import { useThemeSettings } from '../useThemeSettings'

// expo-blur is no longer auto-detected via require() - Metro doesn't rewrite a
// require()-in-try/catch call into its module graph inside an ESM (.mjs) build, so the
// module-level detection this package used to do silently broke as soon as consumers'
// bundlers resolved this package's ESM entry point. <Provider expoBlur={...}> now supplies it
// via context (see ThemeProvider.tsx's BlurModuleContext) instead.
const mockUseTheme = useTheme as jest.MockedFunction<typeof useTheme>
const mockAppearance = Appearance as jest.Mocked<typeof Appearance>
// Cast rather than jest.MockedFunction<typeof View>: the mock's `stub` signature doesn't line up
// with RN's real View prop types, and these tests only care about the raw props each call received.
const mockView = View as unknown as jest.Mock

// Wrapped in jest.fn (identical rendered output) so the tint="dark"/"light" test below can inspect
// what BlurView actually passed it, the same "inspect mock.calls" style used everywhere else in
// this suite - existing tests here only ever assert on the rendered <div>, so this is a no-op for them.
const fakeExpoBlur: ExpoBlurModule = {
  BlurView: jest.fn(({ children }) => <div data-testid='expo-blur-view'>{children}</div>)
}
const mockExpoBlurView = fakeExpoBlur.BlurView as unknown as jest.Mock
// The shared react-native mock's Platform is a plain object, so tests set OS/Version on it directly.
const mockPlatform = Platform as { OS: string; Version?: number }

// The shared StyleSheet mock's flatten is the identity, so nested/falsy style arrays are merged here.
const flatten = (style: unknown): Record<string, unknown> => (Array.isArray(style) ? Object.assign({}, ...style.map(flatten)) : ((style as Record<string, unknown>) ?? {}))
// Props from the latest render of the View carrying this testID (BlurView's own View, here).
const lastPropsOf = (mock: jest.Mock, testID: string) => mock.mock.calls.filter(([props]) => props.testID === testID).slice(-1)[0]?.[0]

beforeEach(() => {
  jest.clearAllMocks()
  mockAppearance.getColorScheme.mockReturnValue('light')
  mockAppearance.addChangeListener.mockReturnValue({ remove: jest.fn() })
})

describe('BlurView', () => {
  it('renders the plain solid fallback when no expo-blur module is injected', () => {
    mockUseTheme.mockReturnValue({ colors: { surface: '#fff' }, dark: false } as ReturnType<typeof useTheme>)
    render(<BlurView>content</BlurView>)
    expect(screen.queryByTestId('expo-blur-view')).toBeNull()
    expect(screen.getByText('content')).toBeTruthy()
  })

  it('renders through the injected expo-blur BlurView when provided via <Provider expoBlur={...}>', () => {
    render(
      <Provider expoBlur={fakeExpoBlur}>
        <BlurView>content</BlurView>
      </Provider>
    )
    expect(screen.getByTestId('expo-blur-view')).toBeTruthy()
  })

  it('falls back to the plain View when blur={false}, even with expo-blur injected', () => {
    render(
      <Provider expoBlur={fakeExpoBlur}>
        <BlurView blur={false}>content</BlurView>
      </Provider>
    )
    expect(screen.queryByTestId('expo-blur-view')).toBeNull()
  })

  // The plain-View fallback branch (no expo-blur injected) is used for all of the variant/elevation/tint
  // cases below: BlurView always renders the tint overlay as the *second* View call (the container is
  // the first), so mockView.mock.calls[1][0].style is the tint's [StyleSheet.absoluteFill, {backgroundColor,
  // opacity}] pair whenever one is rendered, and mockView is called only once when it isn't.

  it.each([
    ['primary', 'primary'],
    ['secondary', 'secondary'],
    ['tertiary', 'tertiary'],
    ['error', 'error']
  ] as const)('resolves variant="%s" tint to colors.%s at the light variant opacity (0.12)', (variant, colorKey) => {
    mockUseTheme.mockReturnValue(MD3LightTheme as any)
    render(<BlurView variant={variant}>content</BlurView>)
    expect(mockView.mock.calls[1][0].style).toEqual([undefined, { backgroundColor: MD3LightTheme.colors[colorKey], opacity: 0.12 }])
  })

  it('resolves variant tint to the dark variant opacity (0.18) when the theme is dark', () => {
    mockUseTheme.mockReturnValue(MD3DarkTheme as any)
    render(<BlurView variant='primary'>content</BlurView>)
    expect(mockView.mock.calls[1][0].style).toEqual([undefined, { backgroundColor: MD3DarkTheme.colors.primary, opacity: 0.18 }])
  })

  it('uses colors.surface as the container background for the default variant', () => {
    mockUseTheme.mockReturnValue(MD3LightTheme as any)
    render(<BlurView>content</BlurView>)
    expect(mockView).toHaveBeenCalledTimes(1)
    expect(mockView.mock.calls[0][0].style).toEqual([{ backgroundColor: MD3LightTheme.colors.surface }, undefined])
  })

  it('uses colors.surfaceVariant as the container background for variant="surfaceVariant"', () => {
    mockUseTheme.mockReturnValue(MD3LightTheme as any)
    render(<BlurView variant='surfaceVariant'>content</BlurView>)
    expect(mockView).toHaveBeenCalledTimes(1)
    expect(mockView.mock.calls[0][0].style).toEqual([{ backgroundColor: MD3LightTheme.colors.surfaceVariant }, undefined])
  })

  it('renders no tint overlay when elevation=0, since ELEVATION_OPACITY[0] is 0', () => {
    mockUseTheme.mockReturnValue(MD3LightTheme as any)
    render(<BlurView elevation={0}>content</BlurView>)
    expect(mockView).toHaveBeenCalledTimes(1)
  })

  it.each([
    [1, 0.05],
    [2, 0.08],
    [3, 0.11],
    [4, 0.12],
    [5, 0.14]
  ] as const)('resolves elevation=%d tint to colors.primary at ELEVATION_OPACITY %s', (elevation, opacity) => {
    mockUseTheme.mockReturnValue(MD3LightTheme as any)
    render(<BlurView elevation={elevation}>content</BlurView>)
    expect(mockView.mock.calls[1][0].style).toEqual([undefined, { backgroundColor: MD3LightTheme.colors.primary, opacity }])
  })

  it('lets variant take precedence over elevation for both tint color and opacity', () => {
    mockUseTheme.mockReturnValue(MD3LightTheme as any)
    // variant='secondary' would resolve to colors.secondary/0.12; elevation=3 alone would resolve to
    // colors.primary/0.11 - asserting colors.secondary/0.12 here proves variant wins on both axes.
    render(
      <BlurView elevation={3} variant='secondary'>
        content
      </BlurView>
    )
    expect(mockView.mock.calls[1][0].style).toEqual([undefined, { backgroundColor: MD3LightTheme.colors.secondary, opacity: 0.12 }])
  })

  it('lets an explicit tintColor+tintOpacity override variant and elevation entirely', () => {
    mockUseTheme.mockReturnValue(MD3LightTheme as any)
    render(
      <BlurView elevation={3} tintColor='#123456' tintOpacity={0.5} variant='secondary'>
        content
      </BlurView>
    )
    expect(mockView.mock.calls[1][0].style).toEqual([undefined, { backgroundColor: '#123456', opacity: 0.5 }])
  })

  it('falls back an explicit tintColor with no tintOpacity to 0.16 opacity in light mode', () => {
    mockUseTheme.mockReturnValue(MD3LightTheme as any)
    render(<BlurView tintColor='#123456'>content</BlurView>)
    expect(mockView.mock.calls[1][0].style).toEqual([undefined, { backgroundColor: '#123456', opacity: 0.16 }])
  })

  it('falls back an explicit tintColor with no tintOpacity to 0.24 opacity in dark mode', () => {
    mockUseTheme.mockReturnValue(MD3DarkTheme as any)
    render(<BlurView tintColor='#123456'>content</BlurView>)
    expect(mockView.mock.calls[1][0].style).toEqual([undefined, { backgroundColor: '#123456', opacity: 0.24 }])
  })

  it('passes tint="dark" to the injected expo-blur BlurView when the theme is dark', () => {
    mockUseTheme.mockReturnValue(MD3DarkTheme as any)
    render(
      <Provider expoBlur={fakeExpoBlur}>
        <BlurView>content</BlurView>
      </Provider>
    )
    expect(mockExpoBlurView.mock.calls[0][0].tint).toBe('dark')
  })

  // expo-blur on Android only really blurs with both a blurTarget and a non-'none' blurMethod;
  // otherwise it paints its tint as a flat translucent fill with the screen showing through
  // unblurred, so BlurView renders its solid look instead.
  describe('on Android', () => {
    const blurTarget = { current: null }

    beforeEach(() => {
      mockPlatform.OS = 'android'
      mockPlatform.Version = 34
    })

    afterEach(() => {
      mockPlatform.OS = 'ios'
      delete mockPlatform.Version
    })

    const renderBlurView = (props: Partial<Parameters<typeof BlurView>[0]> = {}) =>
      render(
        <Provider expoBlur={fakeExpoBlur}>
          <BlurView {...props}>content</BlurView>
        </Provider>
      )

    it('renders the solid fallback without a blurTarget', () => {
      renderBlurView({ blurMethod: 'dimezisBlurView' })
      expect(screen.queryByTestId('expo-blur-view')).toBeNull()
      expect(screen.getByText('content')).toBeTruthy()
    })

    it("renders the solid fallback with a blurTarget but no blurMethod, since expo-blur's defaults to 'none'", () => {
      renderBlurView({ blurTarget })
      expect(screen.queryByTestId('expo-blur-view')).toBeNull()
    })

    it("renders the solid fallback with blurMethod 'none'", () => {
      renderBlurView({ blurMethod: 'none', blurTarget })
      expect(screen.queryByTestId('expo-blur-view')).toBeNull()
    })

    it("blurs with a blurTarget and blurMethod 'dimezisBlurView', forwarding both", () => {
      renderBlurView({ blurMethod: 'dimezisBlurView', blurTarget })
      expect(screen.getByTestId('expo-blur-view')).toBeTruthy()
      expect(mockExpoBlurView.mock.calls[0][0]).toEqual(expect.objectContaining({ blurMethod: 'dimezisBlurView', blurTarget }))
    })

    it("blurs with 'dimezisBlurViewSdk31Plus' on API 31+", () => {
      renderBlurView({ blurMethod: 'dimezisBlurViewSdk31Plus', blurTarget })
      expect(screen.getByTestId('expo-blur-view')).toBeTruthy()
    })

    it("renders the solid fallback with 'dimezisBlurViewSdk31Plus' below API 31, where expo-blur skips the blur", () => {
      mockPlatform.Version = 30
      renderBlurView({ blurMethod: 'dimezisBlurViewSdk31Plus', blurTarget })
      expect(screen.queryByTestId('expo-blur-view')).toBeNull()
    })

    it('accepts the deprecated experimentalBlurMethod as the blur method', () => {
      renderBlurView({ blurTarget, experimentalBlurMethod: 'dimezisBlurView' })
      expect(screen.getByTestId('expo-blur-view')).toBeTruthy()
    })

    it('still renders the solid fallback when blur={false}, even with a working blurTarget/blurMethod', () => {
      renderBlurView({ blur: false, blurMethod: 'dimezisBlurView', blurTarget })
      expect(screen.queryByTestId('expo-blur-view')).toBeNull()
    })
  })

  // On iOS and Android the blur is an absoluteFill layer inside BlurView's own View, the same structure
  // as expo-blur's own native BlurView, rather than the element wrapping the children.
  describe('native blur layer', () => {
    it('renders expo-blur as a childless layer inside its own unpainted View, routing the expo-blur props to it', () => {
      mockUseTheme.mockReturnValue(MD3LightTheme as any)
      const style = { borderRadius: 12 }
      render(
        <Provider expoBlur={fakeExpoBlur}>
          <BlurView blurReductionFactor={2} intensity={80} style={style} testID='blur'>
            content
          </BlurView>
        </Provider>
      )
      const container = lastPropsOf(mockView, 'blur')
      expect(container.style).toBe(style)
      for (const key of ['blurMethod', 'blurReductionFactor', 'blurTarget', 'experimentalBlurMethod', 'intensity', 'tint']) expect(container).not.toHaveProperty(key)
      expect(mockExpoBlurView.mock.calls[0][0]).toEqual(expect.objectContaining({ blurReductionFactor: 2, intensity: 80, style: StyleSheet.absoluteFill, tint: 'light' }))
      expect(screen.getByTestId('expo-blur-view').textContent).toBe('')
      // The blurTint surface layer still sits over the blur.
      expect(mockView.mock.calls.map(([props]) => props.style)).toContainEqual([StyleSheet.absoluteFill, { backgroundColor: MD3LightTheme.colors.surface, opacity: 0.2 }])
    })

    it("ignores a tint prop, following the theme's dark/light instead", () => {
      mockUseTheme.mockReturnValue(MD3DarkTheme as any)
      render(
        <Provider expoBlur={fakeExpoBlur}>
          <BlurView tint='extraLight'>content</BlurView>
        </Provider>
      )
      expect(mockExpoBlurView.mock.calls[0][0].tint).toBe('dark')
    })

    it('lays only surfaceOpacity of the surface over the thinnest material on iOS', () => {
      mockUseTheme.mockReturnValue(MD3DarkTheme as any)
      render(
        <Provider expoBlur={fakeExpoBlur}>
          <BlurView surfaceOpacity={0.3}>content</BlurView>
        </Provider>
      )
      expect(mockExpoBlurView.mock.calls[0][0].tint).toBe('systemUltraThinMaterialDark')
      expect(mockView.mock.calls.map(([props]) => props.style)).toContainEqual([StyleSheet.absoluteFill, { backgroundColor: MD3DarkTheme.colors.surface, opacity: 0.3 }])
    })

    it('keeps the expo-blur props off the solid fallback View', () => {
      mockUseTheme.mockReturnValue(MD3LightTheme as any)
      render(
        <BlurView intensity={80} testID='blur'>
          content
        </BlurView>
      )
      expect(lastPropsOf(mockView, 'blur')).not.toHaveProperty('intensity')
    })
  })

  // On web BlurView's own View is the backdrop-filter element, styled the way expo-blur's web BlurView
  // styles its own: Dialog and Menu fade that View's opacity there, and a faded ancestor would cut the
  // backdrop-filter off from the page behind it.
  describe('on web', () => {
    beforeEach(() => {
      mockPlatform.OS = 'web'
    })

    afterEach(() => {
      mockPlatform.OS = 'ios'
    })

    it('blurs without a blurTarget, styling its own View rather than rendering an expo-blur element', () => {
      mockUseTheme.mockReturnValue(MD3LightTheme as any)
      const style = { borderRadius: 12 }
      render(
        <Provider expoBlur={fakeExpoBlur}>
          <BlurView style={style} testID='blur'>
            content
          </BlurView>
        </Provider>
      )
      expect(screen.queryByTestId('expo-blur-view')).toBeNull()
      // expo-blur's own defaults (intensity 50, tint 'light'), after the passed style as expo-blur orders them.
      expect(lastPropsOf(mockView, 'blur').style).toEqual([style, { backdropFilter: 'saturate(180%) blur(10px)', backgroundColor: 'rgba(249,249,249,0.39)', WebkitBackdropFilter: 'saturate(180%) blur(10px)' }])
      expect(mockView.mock.calls.map(([props]) => props.style)).toContainEqual([StyleSheet.absoluteFill, { backgroundColor: MD3LightTheme.colors.surface, opacity: 0.2 }])
    })

    it("follows intensity (capped at 100, as expo-blur caps it) and the theme's dark tint", () => {
      mockUseTheme.mockReturnValue(MD3DarkTheme as any)
      const { rerender } = render(
        <Provider expoBlur={fakeExpoBlur}>
          <BlurView intensity={80} testID='blur' />
        </Provider>
      )
      expect(flatten(lastPropsOf(mockView, 'blur').style)).toEqual({ backdropFilter: 'saturate(180%) blur(16px)', backgroundColor: 'rgba(25,25,25,0.6240000000000001)', WebkitBackdropFilter: 'saturate(180%) blur(16px)' })
      rerender(
        <Provider expoBlur={fakeExpoBlur}>
          <BlurView intensity={150} testID='blur' />
        </Provider>
      )
      expect(flatten(lastPropsOf(mockView, 'blur').style)).toEqual({ backdropFilter: 'saturate(180%) blur(20px)', backgroundColor: 'rgba(25,25,25,0.78)', WebkitBackdropFilter: 'saturate(180%) blur(20px)' })
    })

    it('leaves out the wash for a surfaceOpacity, the surface laid over the blur at that opacity alone', () => {
      mockUseTheme.mockReturnValue(MD3LightTheme as any)
      render(
        <Provider expoBlur={fakeExpoBlur}>
          <BlurView intensity={100} surfaceOpacity={0.25} testID='blur' />
        </Provider>
      )
      expect(flatten(lastPropsOf(mockView, 'blur').style)).toEqual({ backdropFilter: 'saturate(180%) blur(20px)', backgroundColor: 'transparent', WebkitBackdropFilter: 'saturate(180%) blur(20px)' })
      expect(mockView.mock.calls.map(([props]) => props.style)).toContainEqual([StyleSheet.absoluteFill, { backgroundColor: MD3LightTheme.colors.surface, opacity: 0.25 }])
    })

    it('renders the plain solid surface, with no backdrop-filter, when blur={false}', () => {
      mockUseTheme.mockReturnValue(MD3LightTheme as any)
      render(
        <Provider expoBlur={fakeExpoBlur}>
          <BlurView blur={false} testID='blur'>
            content
          </BlurView>
        </Provider>
      )
      expect(lastPropsOf(mockView, 'blur').style).toEqual([{ backgroundColor: MD3LightTheme.colors.surface }, undefined])
    })
  })

  // Dialog and Menu follow the player's live settings.blur, so flipping it while one is open must not
  // remount BlurView's children: a settings sheet's own Blur toggle would otherwise reset the sheet's
  // scroll offset, cut off the ripple, drop keyboard focus on web and reset any local state inside it.
  describe('when blur flips', () => {
    const lifecycle: string[] = []
    const Probe = () => {
      useEffect(() => {
        lifecycle.push('mount')
        return () => {
          lifecycle.push('unmount')
        }
      }, [])
      return null
    }

    // What Dialog and Menu do: follow settings.blur unless their own blur prop overrides it.
    const SettingsBlurView = (props: BlurViewProps) => <BlurView blur={useBlur()} {...props} />
    let setSettings: (patch: Partial<ThemeSettings>) => void = () => {}
    const SettingsHandle = () => {
      setSettings = useThemeSettings().set
      return null
    }

    describe.each([
      ['ios', {}],
      ['android', { blurMethod: 'dimezisBlurView', blurTarget: { current: null } }],
      ['web', {}]
    ] as const)('on %s', (os, platformProps) => {
      beforeEach(() => {
        lifecycle.length = 0
        mockUseTheme.mockReturnValue(MD3LightTheme as any)
        mockPlatform.OS = os
        mockPlatform.Version = 34
      })

      afterEach(() => {
        mockPlatform.OS = 'ios'
        delete mockPlatform.Version
      })

      const isBlurred = () => (os === 'web' ? 'backdropFilter' in flatten(lastPropsOf(mockView, 'blur').style) : screen.queryByTestId('expo-blur-view') !== null)

      it('keeps its children mounted when the blur prop flips', () => {
        const ui = (blur: boolean) => (
          <Provider expoBlur={fakeExpoBlur}>
            <BlurView {...platformProps} blur={blur} testID='blur'>
              <Probe />
            </BlurView>
          </Provider>
        )
        const { rerender } = render(ui(true))
        expect(isBlurred()).toBe(true)
        rerender(ui(false))
        expect(isBlurred()).toBe(false)
        rerender(ui(true))
        expect(isBlurred()).toBe(true)
        expect(lifecycle).toEqual(['mount'])
      })

      it("keeps its children mounted when Provider's settings.blur flips", () => {
        render(
          <Provider expoBlur={fakeExpoBlur}>
            <SettingsHandle />
            <SettingsBlurView {...platformProps} testID='blur'>
              <Probe />
            </SettingsBlurView>
          </Provider>
        )
        expect(isBlurred()).toBe(true)
        act(() => setSettings({ blur: false }))
        expect(isBlurred()).toBe(false)
        act(() => setSettings({ blur: true }))
        expect(isBlurred()).toBe(true)
        expect(lifecycle).toEqual(['mount'])
      })
    })
  })
})
