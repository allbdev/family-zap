/**
 * A small selectable pill, used for the example messages and the mode switch.
 */
import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ChipProps = {
  label: string;
  selected?: boolean;
  disabled?: boolean;
  onPress: () => void;
  /** Read by screen readers instead of `label`, when the label alone is not enough. */
  accessibilityHint?: string;
};

/** A pill button. When `selected` is set it behaves as a radio option. */
export function Chip({ label, selected, disabled, onPress, accessibilityHint }: ChipProps) {
  const theme = useTheme();
  const isSelectable = selected !== undefined;

  return (
    <Pressable
      accessibilityRole={isSelectable ? 'radio' : 'button'}
      accessibilityState={isSelectable ? { selected, disabled } : { disabled }}
      accessibilityHint={accessibilityHint}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? theme.backgroundSelected : theme.backgroundElement,
          borderColor: selected ? theme.tint : theme.border,
        },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}>
      <ThemedText type="small">{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 36,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.4 },
});
