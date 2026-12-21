import type { ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useCompassState } from './CompassContext';
import { COLORS } from './theme';

const CALIBRATION = ['None', 'Low', 'Medium', 'High'];

/** Shared screen frame: permission, loading and calibration states. */
export function CompassScreen({ children }: { children: (heading: number) => ReactNode }) {
  const { permission, heading, accuracy, disturbed, isOldLocation, error } = useCompassState();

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

  const needsCalibration = accuracy != null && accuracy < 2;

  return (
    <View style={styles.container}>
      {children(heading)}
      {disturbed ? (
        <Text accessibilityLiveRegion="polite" style={[styles.muted, styles.warn]}>
          Metal or a magnet is nearby. Move away from it, or remove a magnetic case.
        </Text>
      ) : (
        <Text style={[styles.muted, needsCalibration && styles.warn]}>
          Calibration: {accuracy == null ? 'Checking…' : (CALIBRATION[accuracy] ?? 'Unknown')}
          {needsCalibration ? ' · move your phone in a figure-8' : ''}
        </Text>
      )}
      {isOldLocation && (
        <Text style={styles.muted}>Using your last known location until GPS finds you. Go near a window or outside.</Text>
      )}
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
