import { type ComponentRef, forwardRef, type ForwardRefExoticComponent, type PropsWithoutRef, type RefAttributes } from 'react'
import { TextInput as RNTextInput } from 'react-native'
import { TextInput as PaperTextInput, type TextInputProps } from 'react-native-paper'

import { usePaperDefaults } from '../PaperDefaultsContext'

type TextInputRef = ComponentRef<typeof RNTextInput>

export const TextInput: ForwardRefExoticComponent<PropsWithoutRef<TextInputProps> & RefAttributes<TextInputRef>> = forwardRef<TextInputRef, TextInputProps>(function TextInput(props, ref) {
  const defaults = usePaperDefaults()
  return <PaperTextInput ref={ref} {...defaults.TextInput} {...props} />
})
