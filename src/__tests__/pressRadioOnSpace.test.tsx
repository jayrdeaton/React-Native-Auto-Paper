import { fireEvent, render, screen } from '@testing-library/react'

type GroupProps = React.HTMLAttributes<HTMLDivElement>

// Read once as the module loads, so each platform gets its own copy.
const propsOn = (os: string): GroupProps => {
  let props: GroupProps = {}
  jest.isolateModules(() => {
    require('react-native').Platform.OS = os
    props = require('../pressRadioOnSpace').pressRadioOnSpace
  })
  return props
}

// What react-native-web's own press code hears: a Return going down on the radio, and coming up.
const heard: string[] = []
const hear = (event: Event) => {
  if ((event as KeyboardEvent).key === 'Enter') heard.push(`${event.type} ${(event.target as Element).getAttribute('aria-label')}`)
}

beforeEach(() => {
  heard.length = 0
  document.addEventListener('keyup', hear)
})
afterEach(() => document.removeEventListener('keyup', hear))

const show = () => {
  render(
    <div role='radiogroup' {...propsOn('web')}>
      {['Red', 'Blue'].map((label) => (
        <div key={label} aria-label={label} onKeyDown={({ nativeEvent }) => hear(nativeEvent)} role='radio' tabIndex={0} />
      ))}
      <button aria-label='Close' />
    </div>
  )
  return { blue: screen.getByRole('radio', { name: 'Blue' }), close: screen.getByRole('button') }
}

describe('pressRadioOnSpace', () => {
  it('hands the focused radio one Return for a Space, and keeps the page from scrolling', () => {
    const { blue } = show()
    expect(fireEvent.keyDown(blue, { key: ' ' })).toBe(false)
    expect(heard).toEqual(['keydown Blue'])
    fireEvent.keyUp(blue, { key: ' ' })
    expect(heard).toEqual(['keydown Blue', 'keyup Blue'])
  })

  it('counts a Space held down once', () => {
    const { blue } = show()
    fireEvent.keyDown(blue, { key: ' ' })
    expect(fireEvent.keyDown(blue, { key: ' ', repeat: true })).toBe(false)
    fireEvent.keyUp(blue, { key: ' ' })
    fireEvent.keyUp(blue, { key: ' ' })
    expect(heard).toEqual(['keydown Blue', 'keyup Blue'])
  })

  it('leaves other keys, and anything but a radio, alone', () => {
    const { blue, close } = show()
    expect(fireEvent.keyDown(blue, { key: 'ArrowDown' })).toBe(true)
    expect(fireEvent.keyDown(close, { key: ' ' })).toBe(true)
    fireEvent.keyUp(close, { key: ' ' })
    expect(heard).toEqual([])
  })

  it.each(['ios', 'android'])('is nothing on %s', (os) => {
    expect(propsOn(os)).toEqual({})
  })
})
