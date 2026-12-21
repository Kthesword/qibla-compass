import * as Haptics from 'expo-haptics';
import { router, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { nextAligned, turnHint } from '../../alignment';
import { Button } from '../../Button';
import { useCompassState } from '../../CompassContext';
import { CompassDial } from '../../CompassDial';
import { CompassScreen, Message, useDialSize } from '../../CompassScreen';
import { cardinal } from '../../heading';
import { distanceToKaabaKm, qiblaBearing, qiblaRelativeAngle } from '../../qibla';
import { QiblaArrow } from '../../QiblaArrow';
import { COLORS } from '../../theme';

export default function Qibla() {
  const { coords, heading, headingProblem, isTrueNorth, permission, locationProblem } = useCompassState();
  const focused = useIsFocused();
  const size = useDialSize();
  const [aligned, setAligned] = useState(false);

  const qibla = coords ? qiblaBearing(coords.latitude, coords.longitude) : null;
  // The bearing is from true north, so a magnetic heading must not be compared with it.
  const live = qibla != null && heading != null && isTrueNorth;
  const next = live && nextAligned(aligned, qibla, heading);
  if (next !== aligned) setAligned(next);

  useEffect(() => {
    if (aligned && focused) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
  }, [aligned, focused]);

  if (coords == null || qibla == null) {
    return (
      <CompassScreen live={false}>
        <NoLocation denied={permission === 'denied'} problem={locationProblem} />
      </CompassScreen>
    );
  }

  const facts = <Facts qibla={qibla} km={distanceToKaabaKm(coords.latitude, coords.longitude)} />;

  if (live) {
    return (
      <CompassScreen live>
        <Text maxFontSizeMultiplier={1.3} accessibilityLiveRegion={aligned ? 'polite' : 'none'}
          style={[styles.status, aligned && { color: COLORS.aligned }]}>
          {aligned ? 'Facing the Qibla' : turnHint(qibla, heading)}
        </Text>
        <QiblaArrow angle={qiblaRelativeAngle(qibla, heading)} aligned={aligned} size={size} />
        {facts}
      </CompassScreen>
    );
  }

  if (headingProblem) {
    return (
      <CompassScreen live={false}>
        <Text style={styles.status}>
          {Math.round(qibla)}° from north
        </Text>
        <CompassDial heading={0} qibla={qibla} size={Math.round(size * 0.8)} fixed />
        <Text style={styles.explain}>
          {headingProblem === 'noSensor'
            ? 'This phone has no compass, so the arrow can’t follow you. Find north another way, then line up N on this dial with it. The gold line shows the Qibla.'
            : 'Allow location to make this arrow follow your phone. Until then, line up N on this dial with north.'}
        </Text>
        {headingProblem === 'needsPermission' && (
          <Button label="Open settings" quiet onPress={() => Linking.openSettings()} />
        )}
        {facts}
      </CompassScreen>
    );
  }

  return (
    <CompassScreen live={false}>
      <Message title="Reading the compass…" />
    </CompassScreen>
  );
}

function NoLocation({ denied, problem }: { denied: boolean; problem: 'off' | 'unavailable' | null }) {
  const pick = <Button label="Choose your city" onPress={() => router.push('/city')} />;
  if (denied) {
    return (
      <Message
        title="Where are you?"
        body="The Qibla depends on where you are. Allow location, or choose your city. Your location never leaves your phone.">
        {pick}
        <Button label="Open settings" quiet onPress={() => Linking.openSettings()} />
      </Message>
    );
  }
  if (problem === 'off') {
    return (
      <Message title="Location is turned off" body="Turn on Location on your phone, or choose your city. You don't need internet for either.">
        {pick}
      </Message>
    );
  }
  if (problem === 'unavailable') {
    return (
      <Message title="Couldn't get your location" body="This phone can't share its location with the app. Choose your city instead.">
        {pick}
      </Message>
    );
  }
  return (
    <Message title="Finding your location…" body="Without internet this can take a few minutes, and works best outside. You can also choose your city.">
      {pick}
    </Message>
  );
}

function Facts({ qibla, km }: { qibla: number; km: number }) {
  return (
    <View style={styles.facts}>
      <Fact label="To Mecca" value={`${groupThousands(Math.round(km))} km`} />
      <View style={styles.divider} />
      <Fact label="From true north" value={`${Math.round(qibla)}° ${cardinal(qibla)}`} />
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact} accessible>
      <Text style={styles.factValue}>{value}</Text>
      <Text style={styles.factLabel}>{label}</Text>
    </View>
  );
}

const groupThousands = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

const styles = StyleSheet.create({
  status: { color: COLORS.text, fontSize: 32, fontWeight: '700', fontVariant: ['tabular-nums'], marginBottom: 20, textAlign: 'center' },
  explain: { color: COLORS.muted, fontSize: 15, lineHeight: 22, textAlign: 'center', maxWidth: 360, marginVertical: 14 },
  facts: { flexDirection: 'row', alignItems: 'center', width: '100%', maxWidth: 380, marginTop: 24 },
  fact: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 8 },
  factValue: { color: COLORS.text, fontSize: 20, fontWeight: '600', fontVariant: ['tabular-nums'], textAlign: 'center' },
  factLabel: { color: COLORS.muted, fontSize: 14, textAlign: 'center' },
  divider: { width: 1, height: 36, backgroundColor: COLORS.line },
});
