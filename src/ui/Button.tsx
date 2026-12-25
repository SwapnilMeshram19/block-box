import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { Icon } from './Icon';
import { Txt } from './Txt';
import { colors, radius } from './theme';

type IconName = React.ComponentProps<typeof Icon>['name'];

interface ButtonProps {
  label: string;
  onPress: () => void;
  icon?: IconName;
  kind?: 'main' | 'quiet';
  small?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, onPress, icon, kind = 'main', small, style }: ButtonProps) {
  const ink = kind === 'main' ? colors.textDark : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        small && styles.small,
        { backgroundColor: kind === 'main' ? colors.text : colors.control },
        pressed && styles.pressed,
        style,
      ]}
    >
      {icon && <Icon name={icon} size={small ? 22 : 26} color={ink} />}
      <Txt size={small ? 18 : 22} weight="semibold" color={ink}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function RoundButton({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.round, pressed && styles.pressed]}
    >
      <Icon name={icon} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 58,
    borderRadius: radius,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  small: { minHeight: 52 },
  round: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.75 },
});
