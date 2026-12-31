import { act, render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { TouchableOpacity } from 'react-native'
import { Button as PaperButton, Chip as PaperChip, FAB as PaperFAB, IconButton as PaperIconButton, SegmentedButtons, TouchableRipple } from 'react-native-paper'

import { AppearancePicker, type AppearanceSegmentsProps } from '../components/AppearancePicker'
import { Button } from '../components/Button'
import { Chip } from '../components/Chip'
import { ColorPicker, defaultColors } from '../components/ColorPicker'
import { FAB } from '../components/FAB'
import { HarmonyPicker } from '../components/HarmonyPicker'
import { IconButton } from '../components/IconButton'
import { PalettePicker } from '../components/PalettePicker'
import { type Pressables, PressablesContext } from '../PressablesContext'

// As in ColorPicker.test.tsx: only whether the content shows matters here.
jest.mock('../components/Dialog', () => {
  const DialogMock = ({ visible, children }: { visible?: boolean; children?: ReactNode }) => (visible ? (children ?? null) : null)
  DialogMock.Content = ({ children }: { children?: ReactNode }) => children ?? null
  return { Dialog: DialogMock }
})

const stub = () => jest.fn(({ children }: { children?: ReactNode }) => <>{children}</>)
const injected = { Button: stub(), Chip: stub(), FAB: stub(), IconButton: stub(), SegmentedButtons: stub(), TouchableOpacity: stub(), TouchableRipple: stub() }
const raw = [PaperButton, PaperChip, PaperFAB, PaperIconButton, SegmentedButtons, TouchableRipple, TouchableOpacity] as unknown as jest.Mock[]

const mount = (children: ReactNode, pressables: Pressables = injected as Pressables) => render(<PressablesContext.Provider value={pressables}>{children}</PressablesContext.Provider>)
const open = () => act(() => (injected.TouchableRipple.mock.calls[0][0] as { onPress: () => void }).onPress())

beforeEach(() => jest.clearAllMocks())

describe("the Provider's pressables", () => {
  it.each([
    ['Button', <Button key='b'>Go</Button>],
    ['Chip', <Chip key='c'>Go</Chip>],
    ['FAB', <FAB key='f' icon='plus' />],
    ['IconButton', <IconButton key='i' icon='plus' />]
  ] as const)('draw %s', (name, element) => {
    mount(element)

    expect(injected[name]).toHaveBeenCalled()
    raw.forEach((component) => expect(component).not.toHaveBeenCalled())
  })

  it.each([
    ['ColorPicker', ColorPicker],
    ['PalettePicker', PalettePicker]
  ])("draw %s's trigger and swatches", (_name, Picker) => {
    const onChange = jest.fn()
    mount(<Picker value='#ffffff' onChange={onChange} />)
    open()

    expect(injected.TouchableOpacity).toHaveBeenCalledTimes(defaultColors.length)
    act(() => (injected.TouchableOpacity.mock.calls[1][0] as unknown as { onPress: () => void }).onPress())
    expect(onChange).toHaveBeenCalledWith(defaultColors[1].value)
    raw.forEach((component) => expect(component).not.toHaveBeenCalled())
  })

  it("draw HarmonyPicker's and AppearancePicker's segments", () => {
    mount(
      <>
        <HarmonyPicker value='triadic' onChange={jest.fn()} />
        <AppearancePicker value='dark' onChange={jest.fn()} />
      </>
    )

    expect(injected.SegmentedButtons).toHaveBeenCalledTimes(2)
    expect(SegmentedButtons).not.toHaveBeenCalled()
  })

  it("give way to AppearancePicker's own segmentedButtons", () => {
    const own = jest.fn((_props: AppearanceSegmentsProps) => null)
    mount(<AppearancePicker value='dark' onChange={jest.fn()} segmentedButtons={own} />)

    expect(own).toHaveBeenCalledTimes(1)
    expect(injected.SegmentedButtons).not.toHaveBeenCalled()
  })

  it('leave any that are missing as they were', () => {
    mount(
      <>
        <Button>Go</Button>
        <IconButton icon='plus' />
      </>,
      { Button: injected.Button } as Pressables
    )

    expect(injected.Button).toHaveBeenCalled()
    expect(PaperButton).not.toHaveBeenCalled()
    expect(PaperIconButton).toHaveBeenCalled()
  })
})
