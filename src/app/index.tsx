import { StyleSheet, Text } from 'react-native';
import { useCompassState } from '../CompassContext';
import { CompassDial } from '../CompassDial';
import { CompassScreen } from '../CompassScreen';
import { cardinal } from '../heading';
import { normalizeDegrees, qiblaBearing } from '../qibla';
import { COLORS } from '../theme';

export default function Compass() {
  const { coords, isTrueNorth } = useCompassState();
  const qibla = coords ? qiblaBearing(coords.latitude, coords.longitude) : null;

  return (
    <CompassScreen>
      {(heading) => (
        <>
          <Text style={styles.heading}>
            {normalizeDegrees(Math.round(heading))}° <Text style={styles.cardinal}>{cardinal(heading)}</Text>
          </Text>
          <Text style={styles.north}>{isTrueNorth ? 'True north' : 'Magnetic north · waiting for location'}</Text>
          <CompassDial heading={heading} qibla={qibla} />
          <Text style={styles.qibla}>{qibla == null ? ' ' : `Qibla ${Math.round(qibla)}°`}</Text>
        </>
      )}
    </CompassScreen>
  );
}

const styles = StyleSheet.create({
  heading: { color: COLORS.text, fontSize: 56, fontWeight: '300', fontVariant: ['tabular-nums'] },
  cardinal: { fontSize: 28, color: COLORS.muted },
  north: { color: COLORS.muted, fontSize: 14, marginBottom: 24 },
  qibla: { color: COLORS.qibla, fontSize: 18, fontWeight: '600', marginTop: 24, marginBottom: 6 },
});
