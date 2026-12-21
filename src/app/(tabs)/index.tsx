import { router } from 'expo-router';
import { Linking, StyleSheet, Text } from 'react-native';
import { Button } from '../../Button';
import { useCompassState } from '../../CompassContext';
import { CompassDial } from '../../CompassDial';
import { CompassScreen, Message, useDialSize } from '../../CompassScreen';
import { cardinal } from '../../heading';
import { useLanguage } from '../../LanguageContext';
import { normalizeDegrees, qiblaBearing } from '../../qibla';
import { COLORS } from '../../theme';

export default function Compass() {
  const { t } = useLanguage();
  const { coords, heading, headingProblem, isTrueNorth } = useCompassState();
  const size = useDialSize();
  const qibla = coords ? qiblaBearing(coords.latitude, coords.longitude) : null;

  if (headingProblem === 'noSensor') {
    return (
      <CompassScreen live={false}>
        <Message
          title={t.noCompassTitle}
          body={t.noCompassBody}>
          <Button label={t.showQibla} onPress={() => router.navigate('/qibla')} />
        </Message>
      </CompassScreen>
    );
  }
  if (headingProblem === 'needsPermission') {
    return (
      <CompassScreen live={false}>
        <Message
          title={t.allowTitle}
          body={t.allowBody}>
          <Button label={t.openSettings} onPress={() => Linking.openSettings()} />
        </Message>
      </CompassScreen>
    );
  }
  if (heading == null) {
    return (
      <CompassScreen live={false}>
        <Message title={t.readingCompass} />
      </CompassScreen>
    );
  }

  return (
    <CompassScreen live>
      <Text maxFontSizeMultiplier={1.2} style={styles.heading}>
        {normalizeDegrees(Math.round(heading))}°<Text style={styles.cardinal}> {t.points[cardinal(heading)]}</Text>
      </Text>
      <Text style={styles.north}>{isTrueNorth ? t.fromTrueNorth : t.fromMagneticNorth}</Text>
      <CompassDial heading={heading} qibla={qibla} size={size} />
      <Text style={styles.qibla}>{qibla == null ? ' ' : t.qiblaAt(Math.round(qibla), t.points[cardinal(qibla)])}</Text>
    </CompassScreen>
  );
}

const styles = StyleSheet.create({
  heading: { color: COLORS.text, fontSize: 64, fontWeight: '300', fontVariant: ['tabular-nums'] },
  cardinal: { fontSize: 30, fontWeight: '600', color: COLORS.muted },
  north: { color: COLORS.muted, fontSize: 14, marginBottom: 20, textAlign: 'center' },
  qibla: { color: COLORS.gold, fontSize: 18, fontWeight: '600', marginTop: 20 },
});
