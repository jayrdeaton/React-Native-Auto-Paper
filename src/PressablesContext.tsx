import { type ComponentType, createContext, useContext } from 'react'
import { type StyleProp, TouchableOpacity, type TouchableOpacityProps, type ViewStyle } from 'react-native'
import { Button, type ButtonProps, Chip, type ChipProps, FAB, type FABProps, IconButton, type IconButtonProps, SegmentedButtons, TouchableRipple, type TouchableRippleProps } from 'react-native-paper'

/** What the pickers hand a segmented control: a single-select bar's props, as Paper's `SegmentedButtons` takes them. */
export type PressableSegmentsProps = {
  value: string
  onValueChange: (value: string | string[]) => void
  buttons: { value: string; label?: string; icon: string; accessibilityLabel: string; checkedColor?: string; uncheckedColor?: string; style?: StyleProp<ViewStyle> }[]
  theme: { roundness: number }
}

/**
 * The controls this package draws its presses with, for `<Provider pressables={...}>`. The names are
 * `@rific/feedback-press`'s, so each of its wrappers fits the slot it's named for.
 */
export type Pressables = {
  Button?: ComponentType<ButtonProps>
  Chip?: ComponentType<ChipProps>
  FAB?: ComponentType<FABProps>
  IconButton?: ComponentType<IconButtonProps>
  SegmentedButtons?: ComponentType<PressableSegmentsProps>
  TouchableOpacity?: ComponentType<TouchableOpacityProps>
  TouchableRipple?: ComponentType<TouchableRippleProps>
}

export const PressablesContext = createContext<Pressables>({})

// Read on render, not at module load, so a test that mocks react-native-paper gets its own.
export function usePressables(): Required<Pressables> {
  const injected = useContext(PressablesContext)
  return {
    Button: injected.Button ?? Button,
    Chip: injected.Chip ?? Chip,
    FAB: injected.FAB ?? FAB,
    IconButton: injected.IconButton ?? IconButton,
    SegmentedButtons: injected.SegmentedButtons ?? (SegmentedButtons as ComponentType<PressableSegmentsProps>),
    TouchableOpacity: injected.TouchableOpacity ?? TouchableOpacity,
    TouchableRipple: injected.TouchableRipple ?? TouchableRipple
  }
}
