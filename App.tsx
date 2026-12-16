import { StatusBar } from 'expo-status-bar';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { CompassDial } from './src/CompassDial';
import { cardinal } from './src/heading';
import { qiblaBearing } from './src/qibla';
import { useCompass } from './src/useCompass';

const CALIBRATION = ['None', 'Low', 'Medium', 'High'];

export default function App() {
  const { permission, heading, isTrueNorth, accuracy, coords, error } = useCompass();
  const qibla = coords ? qiblaBearing(coords.latitude, coords.longitude) : null;

  let body;
  if (permission === 'denied') {
    body = (
      <View style={styles.center}>
        <Text style={styles.title}>Location needed</Text>
        <Text style={styles.muted}>
          Your location is used to correct for true north and to find the Qibla. It never leaves your phone.
        </Text>
        <Pressable style={styles.button} onPress={() => Linking.openSettings()}>
          <Text style={styles.buttonText}>Open settings</Text>
        </Pressable>
      </View>
    );
  } else if (heading == null) {
    body = <Text style={styles.muted}>{error ?? 'Reading compass…'}</Text>;
  } else {
    body = (
      <>
        <Text style={styles.heading}>
          {Math.round(heading)}° <Text style={styles.cardinal}>{cardinal(heading)}</Text>
        </Text>
        <Text style={styles.muted}>{isTrueNorth ? 'True north' : 'Magnetic north · waiting for location'}</Text>
        <View style={{ height: 24 }} />
        <CompassDial heading={heading} qibla={qibla} />
        <View style={{ height: 24 }} />
        {qibla != null && <Text style={styles.qibla}>Qibla {Math.round(qibla)}°</Text>}
        <Text style={[styles.muted, accuracy < 2 && styles.warn]}>
          Calibration: {CALIBRATION[accuracy] ?? 'Unknown'}
          {accuracy < 2 ? ' · move your phone in a figure-8' : ''}
        </Text>
      </>
    );
  }

  return (
    <View style={styles.container}>
      {body}
      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B1118', alignItems: 'center', justifyContent: 'center', padding: 24 },
  center: { alignItems: 'center', gap: 12 },
  title: { color: '#E6EDF5', fontSize: 22, fontWeight: '600' },
  heading: { color: '#E6EDF5', fontSize: 56, fontWeight: '300', fontVariant: ['tabular-nums'] },
  cardinal: { fontSize: 28, color: '#8A96A6' },
  qibla: { color: '#2BB673', fontSize: 18, fontWeight: '600', marginBottom: 6 },
  muted: { color: '#8A96A6', fontSize: 14, textAlign: 'center' },
  warn: { color: '#F0B429' },
  button: { backgroundColor: '#2BB673', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 10 },
  buttonText: { color: '#0B1118', fontWeight: '600' },
});
