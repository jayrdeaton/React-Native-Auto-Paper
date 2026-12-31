import { Platform } from 'react-native'

type KeyDownEvent = Pick<KeyboardEvent, 'key' | 'preventDefault' | 'repeat' | 'stopPropagation'> & { target: EventTarget }

const sendReturn = (type: 'keydown' | 'keyup', target: EventTarget) => target.dispatchEvent(new KeyboardEvent(type, { bubbles: true, cancelable: true, code: 'Enter', key: 'Enter' }))

const releaseSpace = (event: KeyboardEvent) => {
  if (event.key !== ' ' || !event.target) return
  document.removeEventListener('keyup', releaseSpace)
  sendReturn('keyup', event.target)
}

const onKeyDown = (event: KeyDownEvent) => {
  if (event.key !== ' ' || (event.target as Element).getAttribute('role') !== 'radio') return
  // Or the page scrolls.
  event.preventDefault()
  event.stopPropagation()
  // Held down it repeats, which isn't another press.
  if (event.repeat) return
  document.addEventListener('keyup', releaseSpace)
  sendReturn('keydown', event.target)
}

// Props for a radiogroup, so that Space presses the radios in it on the web. react-native-web gives Space only to a button, and Return
// to everything, so this hands the focused radio a Return for it. On the group because TouchableOpacity there drops an onKeyDown of its own.
// `@rific/feedback-press` does the same for its own pressables (its pressOnSpace.ts). Neither package depends on the other, so a change
// to one belongs in both.
export const pressRadioOnSpace: object = Platform.OS === 'web' ? { onKeyDown } : {}
