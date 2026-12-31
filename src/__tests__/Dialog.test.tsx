import { act, render, screen } from '@testing-library/react'
import { useEffect } from 'react'
import { Animated, Appearance, BackHandler, Platform, Pressable, View } from 'react-native'
import { Dialog as PaperDialog, MD3LightTheme, Portal, useTheme } from 'react-native-paper'

// react-native-safe-area-context is a real installed dependency (not aliased via
// moduleNameMapper). Its own official jest mock (react-native-safe-area-context/jest/mock)
// calls jest.requireActual() on the real package, which transitively imports
// react-native/Libraries/Utilities/codegenNativeComponent.js - an ESM file this repo's ts-jest
// transform (scoped to .ts/.tsx, with node_modules untransformed) can't load, so it throws
// "Must use import to load ES Module" here. A minimal local mock of the one export Dialog.tsx
// actually uses sidesteps that chain entirely.
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 })
}))

import type { ReanimatedModule } from '../components/Dialog'
import { Dialog } from '../components/Dialog'
import { Provider } from '../ThemeProvider'
import type { ThemeSettings } from '../ThemeSettingsContext'
import { useThemeSettings } from '../useThemeSettings'

const mockAppearance = Appearance as jest.Mocked<typeof Appearance>
const mockUseTheme = useTheme as jest.MockedFunction<typeof useTheme>
const mockPortal = Portal as unknown as jest.Mock
const mockPaperDialogContent = PaperDialog.Content as jest.MockedFunction<typeof PaperDialog.Content>
const mockPaperDialogActions = PaperDialog.Actions as jest.MockedFunction<typeof PaperDialog.Actions>
const mockAnimatedView = Animated.View as unknown as jest.Mock
const mockAnimatedTiming = Animated.timing as unknown as jest.Mock
const mockBackHandlerAddEventListener = BackHandler.addEventListener as unknown as jest.Mock
const mockPressable = Pressable as unknown as jest.Mock
const mockView = View as unknown as jest.Mock

// A minimal reanimated.View stand-in: a real jest.fn() (not the plain arrow BlurView.test.tsx
// uses for expo-blur) so tests can inspect the props Dialog forwards to it, namely `style`.
const makeFakeReanimatedView = () => jest.fn(({ children, testID }: { children?: React.ReactNode; style?: unknown; testID?: string }) => <div data-testid={testID}>{children}</div>)

beforeEach(() => {
  jest.clearAllMocks()
  mockAppearance.getColorScheme.mockReturnValue('light')
  mockAppearance.addChangeListener.mockReturnValue({ remove: jest.fn() })
  mockUseTheme.mockReturnValue(MD3LightTheme as any)
})

describe('Dialog', () => {
  describe('mounted lifecycle', () => {
    it('renders nothing when visible has always been false', () => {
      const { container } = render(
        <Dialog visible={false} onDismiss={jest.fn()}>
          content
        </Dialog>
      )
      expect(container.textContent).toBe('')
      expect(mockPortal).not.toHaveBeenCalled()
    })

    it('renders children through the mocked Portal passthrough when visible', () => {
      render(
        <Dialog visible onDismiss={jest.fn()}>
          content
        </Dialog>
      )
      expect(mockPortal).toHaveBeenCalled()
      expect(screen.getByText('content')).toBeTruthy()
    })

    it('mounts and renders content when visible transitions from false to true (re-opening a closed dialog)', () => {
      const { rerender } = render(
        <Dialog visible={false} onDismiss={jest.fn()}>
          content
        </Dialog>
      )
      expect(screen.queryByText('content')).toBeNull()

      rerender(
        <Dialog visible onDismiss={jest.fn()}>
          content
        </Dialog>
      )
      expect(screen.getByText('content')).toBeTruthy()
    })

    it('keeps content mounted through the fade-out until the animation callback reports finished, then unmounts', () => {
      const { rerender } = render(
        <Dialog visible onDismiss={jest.fn()}>
          content
        </Dialog>
      )
      expect(screen.getByText('content')).toBeTruthy()

      // Override just the next Animated.timing() call (the fade-out one the upcoming rerender
      // triggers) so its start() doesn't auto-resolve like the shared mock's default does -
      // that lets this test observe the "still mounted mid-fade" state as a distinct step.
      const startSpy = jest.fn()
      mockAnimatedTiming.mockReturnValueOnce({ start: startSpy })

      rerender(
        <Dialog visible={false} onDismiss={jest.fn()}>
          content
        </Dialog>
      )

      expect(startSpy).toHaveBeenCalledTimes(1)
      expect(screen.getByText('content')).toBeTruthy()

      const onComplete = startSpy.mock.calls[0][0]
      act(() => {
        onComplete({ finished: true })
      })

      expect(screen.queryByText('content')).toBeNull()
    })

    it('does not unmount when the fade-out animation reports finished: false (e.g. interrupted)', () => {
      const { rerender } = render(
        <Dialog visible onDismiss={jest.fn()}>
          content
        </Dialog>
      )

      const startSpy = jest.fn()
      mockAnimatedTiming.mockReturnValueOnce({ start: startSpy })

      rerender(
        <Dialog visible={false} onDismiss={jest.fn()}>
          content
        </Dialog>
      )

      const onComplete = startSpy.mock.calls[0][0]
      act(() => {
        onComplete({ finished: false })
      })

      expect(screen.getByText('content')).toBeTruthy()
    })
  })

  describe('hardware back button', () => {
    it('registers a hardwareBackPress listener while visible, and removes it once visible becomes false', () => {
      const { rerender } = render(
        <Dialog visible onDismiss={jest.fn()}>
          content
        </Dialog>
      )
      expect(mockBackHandlerAddEventListener).toHaveBeenCalledWith('hardwareBackPress', expect.any(Function))
      const { remove } = mockBackHandlerAddEventListener.mock.results[0].value

      rerender(
        <Dialog visible={false} onDismiss={jest.fn()}>
          content
        </Dialog>
      )
      expect(remove).toHaveBeenCalledTimes(1)
    })

    it('never registers a listener when visible has always been false', () => {
      render(
        <Dialog visible={false} onDismiss={jest.fn()}>
          content
        </Dialog>
      )
      expect(mockBackHandlerAddEventListener).not.toHaveBeenCalled()
    })

    it('calls onDismiss and returns true when dismissable is true (default)', () => {
      const onDismiss = jest.fn()
      render(
        <Dialog visible onDismiss={onDismiss}>
          content
        </Dialog>
      )
      const handler = mockBackHandlerAddEventListener.mock.calls[0][1]
      expect(handler()).toBe(true)
      expect(onDismiss).toHaveBeenCalledTimes(1)
    })

    it('calls onDismiss when dismissableBackButton is true, even with dismissable false', () => {
      const onDismiss = jest.fn()
      render(
        <Dialog visible dismissable={false} dismissableBackButton onDismiss={onDismiss}>
          content
        </Dialog>
      )
      const handler = mockBackHandlerAddEventListener.mock.calls[0][1]
      expect(handler()).toBe(true)
      expect(onDismiss).toHaveBeenCalledTimes(1)
    })

    it('does not call onDismiss when both dismissable and dismissableBackButton are false, but still returns true', () => {
      const onDismiss = jest.fn()
      render(
        <Dialog visible dismissable={false} onDismiss={onDismiss}>
          content
        </Dialog>
      )
      const handler = mockBackHandlerAddEventListener.mock.calls[0][1]
      expect(handler()).toBe(true)
      expect(onDismiss).not.toHaveBeenCalled()
    })
  })

  describe('backdrop press', () => {
    it('disables the backdrop and clears onPress when dismissable={false}', () => {
      const onDismiss = jest.fn()
      render(
        <Dialog visible dismissable={false} onDismiss={onDismiss}>
          content
        </Dialog>
      )
      const backdropCall = mockPressable.mock.calls.find(([props]) => props.testID === 'dialog-backdrop')
      expect(backdropCall?.[0].disabled).toBe(true)
      expect(backdropCall?.[0].onPress).toBeUndefined()
    })

    it('enables the backdrop with onPress=onDismiss when dismissable is true (default)', () => {
      const onDismiss = jest.fn()
      render(
        <Dialog visible onDismiss={onDismiss}>
          content
        </Dialog>
      )
      const backdropCall = mockPressable.mock.calls.find(([props]) => props.testID === 'dialog-backdrop')
      expect(backdropCall?.[0].disabled).toBe(false)
      expect(backdropCall?.[0].onPress).toBe(onDismiss)
    })
  })

  describe('first-child top spacing', () => {
    it('merges { marginTop: 24 } into a Dialog.Content first child under the (isV3) mock theme', () => {
      render(
        <Dialog visible onDismiss={jest.fn()}>
          <Dialog.Content>content</Dialog.Content>
        </Dialog>
      )
      expect(mockPaperDialogContent.mock.calls[0][0].style).toEqual([{ marginTop: 24 }, undefined])
    })

    it('leaves a non-element first child unmerged, and does not touch a later Dialog.Content sibling', () => {
      render(
        <Dialog visible onDismiss={jest.fn()}>
          {'not an element'}
          <Dialog.Content>content</Dialog.Content>
        </Dialog>
      )
      expect(mockPaperDialogContent.mock.calls[0][0].style).toBeUndefined()
    })

    it('does not merge marginTop into a non-Content first child under the isV3 mock theme', () => {
      render(
        <Dialog visible onDismiss={jest.fn()}>
          <Dialog.Actions>content</Dialog.Actions>
        </Dialog>
      )
      expect(mockPaperDialogActions.mock.calls[0][0].style).toBeUndefined()
    })

    it('merges { paddingTop: 24 } instead, gated to Dialog.Content, when the theme reports isV3: false', () => {
      mockUseTheme.mockReturnValueOnce({ ...MD3LightTheme, isV3: false } as any)
      render(
        <Dialog visible onDismiss={jest.fn()}>
          <Dialog.Content>content</Dialog.Content>
        </Dialog>
      )
      expect(mockPaperDialogContent.mock.calls[0][0].style).toEqual([{ paddingTop: 24 }, undefined])
    })

    it('does not merge any style when isV3 is false and the first child is not Dialog.Content', () => {
      mockUseTheme.mockReturnValueOnce({ ...MD3LightTheme, isV3: false } as any)
      render(
        <Dialog visible onDismiss={jest.fn()}>
          <Dialog.Actions>content</Dialog.Actions>
        </Dialog>
      )
      expect(mockPaperDialogActions.mock.calls[0][0].style).toBeUndefined()
    })
  })

  describe('reanimated wrapper', () => {
    it('renders the card inside reanimated.View, forwarding animatedStyle, when both reanimated and animatedStyle are provided', () => {
      const fakeReanimatedView = makeFakeReanimatedView()
      const fakeReanimated: ReanimatedModule = { View: fakeReanimatedView }
      const animatedStyle = { opacity: 1 }

      render(
        <Provider reanimated={fakeReanimated}>
          <Dialog visible animatedStyle={animatedStyle} onDismiss={jest.fn()}>
            content
          </Dialog>
        </Provider>
      )

      expect(screen.getByTestId('dialog-animated-wrapper')).toBeTruthy()
      expect(screen.getByText('content')).toBeTruthy()
      expect(fakeReanimatedView.mock.calls[0][0].style).toBe(animatedStyle)
    })

    it('falls back to the plain wrapper when reanimated is provided but animatedStyle is not', () => {
      const fakeReanimatedView = makeFakeReanimatedView()
      const fakeReanimated: ReanimatedModule = { View: fakeReanimatedView }

      render(
        <Provider reanimated={fakeReanimated}>
          <Dialog visible onDismiss={jest.fn()}>
            content
          </Dialog>
        </Provider>
      )

      expect(screen.queryByTestId('dialog-animated-wrapper')).toBeNull()
      expect(fakeReanimatedView).not.toHaveBeenCalled()
      expect(screen.getByText('content')).toBeTruthy()
    })

    it('falls back to the plain wrapper when animatedStyle is provided but no reanimated module is injected', () => {
      const animatedStyle = { opacity: 1 }
      render(
        <Dialog visible animatedStyle={animatedStyle} onDismiss={jest.fn()}>
          content
        </Dialog>
      )

      expect(screen.queryByTestId('dialog-animated-wrapper')).toBeNull()
      expect(screen.getByText('content')).toBeTruthy()
    })
  })

  // On web, an ancestor below opacity 1 cuts the card's CSS backdrop-filter off from the page, and
  // Chromium doesn't restore it once that ancestor is back at 1, so there the fade can't sit on the
  // layer wrapping the card.
  describe('fade placement', () => {
    // The shared react-native mock's Platform is a plain object, so these tests set OS on it directly.
    const mockPlatform = Platform as { OS: string }
    afterEach(() => {
      mockPlatform.OS = 'ios'
    })

    // The shared StyleSheet mock's flatten is the identity, so nested/falsy style arrays are merged here
    const flatten = (style: unknown): Record<string, unknown> => (Array.isArray(style) ? Object.assign({}, ...style.map(flatten)) : ((style as Record<string, unknown>) ?? {}))
    const propsOf = (mock: jest.Mock, testID: string) => mock.mock.calls.find(([props]) => props.testID === testID)?.[0]
    const opacityOf = (mock: jest.Mock, testID: string) => flatten(propsOf(mock, testID).style).opacity

    const renderDialog = () => {
      render(
        <Dialog visible onDismiss={jest.fn()}>
          content
        </Dialog>
      )
      return (Animated.Value as unknown as jest.Mock).mock.results[0].value
    }

    it('fades the whole layer on native, leaving the backdrop and card unfaded', () => {
      const opacity = renderDialog()
      expect(opacity).toBeDefined()
      expect(opacityOf(mockAnimatedView, 'dialog')).toBe(opacity)
      expect(opacityOf(mockPressable, 'dialog-backdrop')).toBeUndefined()
      expect(opacityOf(mockView, 'dialog-surface')).toBeUndefined()
      expect(propsOf(mockPressable, 'dialog-backdrop').__animated).toBeUndefined()
      expect(propsOf(mockView, 'dialog-surface').__animated).toBeUndefined()
    })

    it('on web, fades the backdrop and the card (the backdrop-filter element) instead, off the same value', () => {
      mockPlatform.OS = 'web'
      const opacity = renderDialog()
      expect(opacity).toBeDefined()
      expect(opacityOf(mockAnimatedView, 'dialog')).toBeUndefined()
      expect(opacityOf(mockPressable, 'dialog-backdrop')).toBe(opacity)
      expect(opacityOf(mockView, 'dialog-surface')).toBe(opacity)
      expect(propsOf(mockPressable, 'dialog-backdrop').__animated).toBe(true)
      expect(propsOf(mockView, 'dialog-surface').__animated).toBe(true)
    })

    it("on web, keeps a numeric opacity from the card's own style by multiplying it into the fade", () => {
      mockPlatform.OS = 'web'
      const halfOpaque = { opacity: 0.5 }
      render(
        <Dialog style={halfOpaque} visible onDismiss={jest.fn()}>
          content
        </Dialog>
      )
      const opacity = (Animated.Value as unknown as jest.Mock).mock.results[0].value
      expect(opacityOf(mockView, 'dialog-surface')).toEqual({ __multiply: [opacity, 0.5] })
      expect(opacityOf(mockPressable, 'dialog-backdrop')).toBe(opacity)
    })
  })

  describe("animation='slide'", () => {
    const mockPlatform = Platform as { OS: string }
    afterEach(() => {
      mockPlatform.OS = 'ios'
    })

    const flatten = (style: unknown): Record<string, unknown> => (Array.isArray(style) ? Object.assign({}, ...style.map(flatten)) : (style as Record<string, unknown>) || {})
    const lastStyle = (mock: jest.Mock, testID: string) => flatten(mock.mock.calls.filter(([props]) => props.testID === testID).at(-1)![0].style)
    const dialog = (visible: boolean) => (
      <Dialog animation='slide' visible={visible} onDismiss={jest.fn()}>
        content
      </Dialog>
    )
    const value = () => (Animated.Value as unknown as jest.Mock).mock.results[0].value

    it.each(['ios', 'android', 'web'])('moves the card up from under the window on %s, fading only the backdrop', (os) => {
      mockPlatform.OS = os
      render(dialog(true))

      expect(lastStyle(mockAnimatedView, 'dialog-wrapper').transform).toEqual([{ translateY: { __interpolate: { inputRange: [0, 1], outputRange: [874, 0] } } }])
      expect(lastStyle(mockPressable, 'dialog-backdrop').opacity).toBe(value())
      expect(lastStyle(mockAnimatedView, 'dialog')).toMatchObject({ overflow: 'hidden' })
      expect(lastStyle(mockAnimatedView, 'dialog').opacity).toBeUndefined()
      expect(lastStyle(mockView, 'dialog-surface').opacity).toBeUndefined()
    })

    it('slides in even when it mounts already visible, where a fade starts open', () => {
      render(dialog(true))
      expect(value().__value).toBe(0)
      ;(Animated.Value as unknown as jest.Mock).mockClear()

      render(
        <Dialog visible onDismiss={jest.fn()}>
          content
        </Dialog>
      )
      expect(value().__value).toBe(1)
    })

    it('stays mounted until it has slid back out, a little quicker than it came in', () => {
      const { rerender } = render(dialog(true))
      expect(mockAnimatedTiming.mock.calls.at(-1)![1]).toMatchObject({ duration: 320, toValue: 1 })

      const start = jest.fn()
      mockAnimatedTiming.mockReturnValueOnce({ start })
      rerender(dialog(false))
      expect(mockAnimatedTiming.mock.calls.at(-1)![1]).toMatchObject({ duration: 260, toValue: 0 })
      expect(screen.getByText('content')).toBeTruthy()

      act(() => start.mock.calls[0][0]({ finished: true }))
      expect(screen.queryByText('content')).toBeNull()
    })

    it('takes no time under Reduce Motion, which Paper reports as a scale of 0', () => {
      mockUseTheme.mockReturnValue({ ...MD3LightTheme, animation: { scale: 0 } } as any)
      render(dialog(true))
      expect(mockAnimatedTiming.mock.calls.at(-1)![1]).toMatchObject({ duration: 0, toValue: 1 })
    })
  })

  // The player's settings sheet is itself a Dialog with a Blur toggle in it, so flipping settings.blur
  // while a Dialog is open must not remount its content (scroll offset, focus, ripples, local state).
  describe('blur toggle while open', () => {
    const mockPlatform = Platform as { OS: string }
    afterEach(() => {
      mockPlatform.OS = 'ios'
    })

    const fakeExpoBlur = { BlurView: () => <div data-testid='expo-blur-view' /> }
    const flatten = (style: unknown): Record<string, unknown> => (Array.isArray(style) ? Object.assign({}, ...style.map(flatten)) : ((style as Record<string, unknown>) ?? {}))
    const lastSurfaceStyle = () => flatten(mockView.mock.calls.filter(([props]) => props.testID === 'dialog-surface').slice(-1)[0][0].style)

    it.each(['ios', 'web'])('keeps the content mounted when settings.blur flips on %s', (os) => {
      mockPlatform.OS = os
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
      let setSettings: (patch: Partial<ThemeSettings>) => void = () => {}
      const SettingsHandle = () => {
        setSettings = useThemeSettings().set
        return null
      }
      const isBlurred = () => (os === 'web' ? 'backdropFilter' in lastSurfaceStyle() : screen.queryByTestId('expo-blur-view') !== null)

      render(
        <Provider expoBlur={fakeExpoBlur}>
          <SettingsHandle />
          <Dialog visible onDismiss={jest.fn()}>
            <Probe />
          </Dialog>
        </Provider>
      )
      expect(isBlurred()).toBe(true)
      act(() => setSettings({ blur: false }))
      expect(isBlurred()).toBe(false)
      act(() => setSettings({ blur: true }))
      expect(isBlurred()).toBe(true)
      expect(lifecycle).toEqual(['mount'])
    })

    it('on web, keeps the fade on the backdrop-filter element itself when blurred', () => {
      mockPlatform.OS = 'web'
      render(
        <Provider expoBlur={fakeExpoBlur}>
          <Dialog visible onDismiss={jest.fn()}>
            content
          </Dialog>
        </Provider>
      )
      const opacity = (Animated.Value as unknown as jest.Mock).mock.results[0].value
      expect(lastSurfaceStyle()).toEqual(expect.objectContaining({ backdropFilter: 'saturate(180%) blur(10px)', opacity }))
      expect(screen.queryByTestId('expo-blur-view')).toBeNull()
    })
  })

  describe('testID threading', () => {
    it('threads a custom testID through to testID, -backdrop, -wrapper, -surface, and -animated-wrapper', () => {
      const fakeReanimatedView = makeFakeReanimatedView()
      const fakeReanimated: ReanimatedModule = { View: fakeReanimatedView }
      const animatedStyle = { opacity: 1 }

      render(
        <Provider reanimated={fakeReanimated}>
          <Dialog visible animatedStyle={animatedStyle} onDismiss={jest.fn()} testID='myDialog'>
            content
          </Dialog>
        </Provider>
      )

      expect(mockAnimatedView.mock.calls.some(([props]) => props.testID === 'myDialog')).toBe(true)
      expect(mockPressable.mock.calls.some(([props]) => props.testID === 'myDialog-backdrop')).toBe(true)
      expect(mockView.mock.calls.some(([props]) => props.testID === 'myDialog-wrapper')).toBe(true)
      expect(mockView.mock.calls.some(([props]) => props.testID === 'myDialog-surface')).toBe(true)
      expect(screen.getByTestId('myDialog-animated-wrapper')).toBeTruthy()
    })
  })
})
