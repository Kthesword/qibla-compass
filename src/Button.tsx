import { Pressable, StyleSheet, Text } from 'react-native';
import { COLORS } from './theme';

type Props = { label: string; onPress: () => void; quiet?: boolean };

export function Button({ label, onPress, quiet }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.button, quiet ? styles.quiet : styles.solid, pressed && { opacity: 0.7 }]}>
      <Text style={[styles.label, { color: quiet ? COLORS.text : COLORS.background }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 48, paddingHorizontal: 22, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  solid: { backgroundColor: COLORS.gold },
  quiet: { borderWidth: 1, borderColor: COLORS.line },
  label: { fontSize: 16, fontWeight: '600' },
});
