import { router } from 'expo-router';
import { Linking, StyleSheet, Text } from 'react-native';
import { Button } from '../../Button';
import { useCompassState } from '../../CompassContext';
import { CompassDial } from '../../CompassDial';
import { CompassScreen, Message, useDialSize } from '../../CompassScreen';
import { cardinal } from '../../heading';
import { normalizeDegrees, qiblaBearing } from '../../qibla';
import { COLORS } from '../../theme';

export default function Compass() {
  const { coords, heading, headingProblem, isTrueNorth } = useCompassState();
  const size = useDialSize();
  const qibla = coords ? qiblaBearing(coords.latitude, coords.longitude) : null;

  if (headingProblem === 'noSensor') {
    return (
      <CompassScreen live={false}>
        <Message
          title="This phone has no compass"
          body="It doesn't have the magnetic sensor a compass needs. You can still see the Qibla direction, measured from north.">
          <Button label="Show the Qibla direction" onPress={() => router.navigate('/qibla')} />
        </Message>
      </CompassScreen>
    );
  }
  if (headingProblem === 'needsPermission') {
    return (
      <CompassScreen live={false}>
        <Message
          title="Allow location to use the compass"
          body="iPhone only shares the compass with apps that can use your location. It never leaves your phone.">
          <Button label="Open settings" onPress={() => Linking.openSettings()} />
        </Message>
      </CompassScreen>
    );
  }
  if (heading == null) {
    return (
      <CompassScreen live={false}>
        <Message title="Reading the compass…" />
      </CompassScreen>
    );
  }

  return (
    <CompassScreen live>
      <Text maxFontSizeMultiplier={1.2} style={styles.heading}>
        {normalizeDegrees(Math.round(heading))}°<Text style={styles.cardinal}> {cardinal(heading)}</Text>
      </Text>
      <Text style={styles.north}>{isTrueNorth ? 'From true north' : 'From magnetic north until your location is known'}</Text>
      <CompassDial heading={heading} qibla={qibla} size={size} />
      <Text style={styles.qibla}>{qibla == null ? ' ' : `Qibla ${Math.round(qibla)}° ${cardinal(qibla)}`}</Text>
    </CompassScreen>
  );
}

const styles = StyleSheet.create({
  heading: { color: COLORS.text, fontSize: 64, fontWeight: '300', fontVariant: ['tabular-nums'] },
  cardinal: { fontSize: 30, fontWeight: '600', color: COLORS.muted },
  north: { color: COLORS.muted, fontSize: 14, marginBottom: 20, textAlign: 'center' },
  qibla: { color: COLORS.gold, fontSize: 18, fontWeight: '600', marginTop: 20 },
});
