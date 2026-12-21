import * as Haptics from 'expo-haptics';
import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { nextAligned, turnHint } from '../alignment';
import { useCompassState } from '../CompassContext';
import { CompassScreen } from '../CompassScreen';
import { distanceToKaabaKm, qiblaBearing, qiblaRelativeAngle } from '../qibla';
import { QiblaArrow } from '../QiblaArrow';
import { COLORS } from '../theme';

export default function Qibla() {
  const { coords, heading: current, isTrueNorth, error } = useCompassState();
  const focused = useIsFocused();
  const [aligned, setAligned] = useState(false);

  // The bearing is from true north, so a magnetic heading must not be compared with it.
  const qibla = coords && isTrueNorth ? qiblaBearing(coords.latitude, coords.longitude) : null;
  const next = qibla != null && current != null && nextAligned(aligned, qibla, current);
  if (next !== aligned) setAligned(next);

  useEffect(() => {
    if (aligned && focused) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
  }, [aligned, focused]);

  return (
    <CompassScreen>
      {(heading) =>
        coords == null || qibla == null ? (
          <Text style={styles.waiting}>{error ?? 'Finding your location…'}</Text>
        ) : (
          <>
            <Text style={[styles.status, aligned && styles.aligned]}>
              {aligned ? 'Facing the Qibla' : turnHint(qibla, heading)}
            </Text>
            <QiblaArrow angle={qiblaRelativeAngle(qibla, heading)} aligned={aligned} />
            <Text style={styles.distance}>
              {Math.round(distanceToKaabaKm(coords.latitude, coords.longitude)).toLocaleString()} km to Mecca
            </Text>
            <Text style={styles.bearing}>Qibla {Math.round(qibla)}° from true north</Text>
          </>
        )
      }
    </CompassScreen>
  );
}

const styles = StyleSheet.create({
  waiting: { color: COLORS.text, fontSize: 18, textAlign: 'center', marginBottom: 12 },
  status: { color: COLORS.text, fontSize: 30, fontWeight: '600', fontVariant: ['tabular-nums'], marginBottom: 28 },
  aligned: { color: COLORS.qibla },
  distance: { color: COLORS.text, fontSize: 20, fontWeight: '600', marginTop: 28 },
  bearing: { color: COLORS.muted, fontSize: 14, marginTop: 4, marginBottom: 6 },
});
