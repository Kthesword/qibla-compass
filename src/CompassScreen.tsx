import type { ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useCompassState } from './CompassContext';
import { COLORS } from './theme';

const CALIBRATION = ['None', 'Low', 'Medium', 'High'];

/** Shared screen frame: permission, loading and calibration states. */
export function CompassScreen({ children }: { children: (heading: number) => ReactNode }) {
  const { permission, heading, accuracy, error } = useCompassState();

  if (permission === 'denied') {
    return (
      <View style={[styles.container, { gap: 12 }]}>
        <Text style={styles.title}>Location needed</Text>
        <Text style={styles.muted}>
          Your location is used to correct for true north and to find the Qibla. It never leaves your phone.
        </Text>
        <Pressable accessibilityRole="button" style={styles.button} onPress={() => Linking.openSettings()}>
          <Text style={styles.buttonText}>Open settings</Text>
        </Pressable>
      </View>
    );
  }

  if (heading == null) {
    return (
      <View style={styles.container}>
        <Text style={styles.muted}>{error ?? 'Reading compass…'}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {children(heading)}
      <Text style={[styles.muted, accuracy < 2 && styles.warn]}>
        Calibration: {CALIBRATION[accuracy] ?? 'Unknown'}
        {accuracy < 2 ? ' · move your phone in a figure-8' : ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { color: COLORS.text, fontSize: 22, fontWeight: '600' },
  muted: { color: COLORS.muted, fontSize: 14, textAlign: 'center' },
  warn: { color: COLORS.warn },
  button: { backgroundColor: COLORS.qibla, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 10 },
  buttonText: { color: COLORS.background, fontWeight: '600' },
});
