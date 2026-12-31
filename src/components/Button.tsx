import type { ButtonProps } from 'react-native-paper'

import { usePaperDefaults } from '../PaperDefaultsContext'
import { usePressables } from '../PressablesContext'

export function Button(props: ButtonProps) {
  const defaults = usePaperDefaults()
  const pressables = usePressables()
  return <pressables.Button {...defaults.Button} {...props} />
}
