import { render } from '@testing-library/react'
import { SegmentedButtons } from 'react-native-paper'

import { AppearancePicker, type AppearanceSegmentsProps } from '../components/AppearancePicker'

const mockSegmentedButtons = SegmentedButtons as jest.MockedFunction<typeof SegmentedButtons>

beforeEach(() => {
  jest.clearAllMocks()
})

describe('AppearancePicker', () => {
  it('passes the current value through and maps onValueChange to onChange', () => {
    const onChange = jest.fn()
    render(<AppearancePicker value='dark' onChange={onChange} />)

    const call = mockSegmentedButtons.mock.calls[0][0]
    expect(call.value).toBe('dark')

    // AppearancePicker never sets multiSelect, so onValueChange is always the single-value
    // (value: string) => void overload, cast past the SegmentedButtonsProps union TS can't
    // narrow from a plain mock call.
    const onValueChange = call.onValueChange as (value: string) => void
    onValueChange('light')
    expect(onChange).toHaveBeenCalledWith('light')
  })

  it('shows a label per segment by default', () => {
    render(<AppearancePicker value='system' onChange={jest.fn()} />)

    const { buttons } = mockSegmentedButtons.mock.calls[0][0]
    expect(buttons.map((b) => b.label)).toEqual(['System', 'Light', 'Dark'])
  })

  it('hides the visual label but keeps accessibilityLabel when showLabels is false', () => {
    render(<AppearancePicker value='system' onChange={jest.fn()} showLabels={false} />)

    const { buttons } = mockSegmentedButtons.mock.calls[0][0]
    expect(buttons.map((b) => b.label)).toEqual([undefined, undefined, undefined])
    expect(buttons.map((b) => b.accessibilityLabel)).toEqual(['System', 'Light', 'Dark'])
  })

  it('uses monitor/white-balance-sunny/weather-night by default', () => {
    render(<AppearancePicker value='system' onChange={jest.fn()} />)

    const { buttons } = mockSegmentedButtons.mock.calls[0][0]
    expect(buttons.map((b) => b.icon)).toEqual(['monitor', 'white-balance-sunny', 'weather-night'])
  })

  it('draws the segments with the given control in place of Paper', () => {
    const Segments = jest.fn((_props: AppearanceSegmentsProps) => null)
    const onChange = jest.fn()
    render(<AppearancePicker value='light' onChange={onChange} segmentedButtons={Segments} />)

    expect(mockSegmentedButtons).not.toHaveBeenCalled()
    const props = Segments.mock.calls[0][0]
    expect(props.value).toBe('light')
    expect(props.buttons.map((b) => b.value)).toEqual(['system', 'light', 'dark'])
    props.onValueChange('dark')
    expect(onChange).toHaveBeenCalledWith('dark')
  })

  it("rounds the ends at 19pt, so iOS draws the last segment clean, on Paper's segments and a caller's own alike", () => {
    const Segments = jest.fn((_props: AppearanceSegmentsProps) => null)
    render(<AppearancePicker value='light' onChange={jest.fn()} />)
    render(<AppearancePicker value='light' onChange={jest.fn()} segmentedButtons={Segments} />)

    expect(mockSegmentedButtons.mock.calls[0][0].theme).toEqual({ roundness: 3.8 })
    expect(Segments.mock.calls[0][0].theme).toEqual({ roundness: 3.8 })
  })

  it("lets a caller's own segments draw with a theme of their own", () => {
    const Square = (props: AppearanceSegmentsProps) => <SegmentedButtons {...props} theme={{ ...props.theme, roundness: 1 }} />
    render(<AppearancePicker value='light' onChange={jest.fn()} segmentedButtons={Square} />)

    expect(mockSegmentedButtons.mock.calls[0][0].theme).toEqual({ roundness: 1 })
  })

  it('ignores a multi-select array, since the picker is never multi-select', () => {
    const Segments = jest.fn((_props: AppearanceSegmentsProps) => null)
    const onChange = jest.fn()
    render(<AppearancePicker value='light' onChange={onChange} segmentedButtons={Segments} />)

    Segments.mock.calls[0][0].onValueChange(['dark'])
    expect(onChange).not.toHaveBeenCalled()
  })

  it('overrides only the given icons, leaving the rest at their default', () => {
    render(<AppearancePicker value='system' onChange={jest.fn()} icons={{ system: 'theme-light-dark' }} />)

    const { buttons } = mockSegmentedButtons.mock.calls[0][0]
    expect(buttons.map((b) => b.icon)).toEqual(['theme-light-dark', 'white-balance-sunny', 'weather-night'])
  })
})
