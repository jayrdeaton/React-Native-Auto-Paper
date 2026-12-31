import type { FABProps } from 'react-native-paper'

import { usePaperDefaults } from '../PaperDefaultsContext'
import { usePressables } from '../PressablesContext'

export function FAB(props: FABProps) {
  const defaults = usePaperDefaults()
  const pressables = usePressables()
  return <pressables.FAB {...defaults.FAB} {...props} />
}
