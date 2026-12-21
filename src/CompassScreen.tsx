import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCompassState } from './CompassContext';
import { LocationBar } from './LocationBar';
import { COLORS } from './theme';

const CALIBRATION = ['unreliable', 'low', 'medium', 'high'];

/** Dial size that leaves room for the text on small phones and tablets. */
export function useDialSize() {
  const { width, height } = useWindowDimensions();
  return Math.round(Math.min(width - 32, height * 0.46, 460));
}

/** Screen frame: the place in use on top, compass health at the bottom. */
export function CompassScreen({ children, live }: { children: ReactNode; live: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { paddingTop: insets.top + 8 }]}>
      <LocationBar />
      <ScrollView contentContainerStyle={styles.content} alwaysBounceVertical={false}>
        {children}
      </ScrollView>
      {live && <CompassHealth />}
    </View>
  );
}

/** One line on how far to trust the compass, worst problem first. */
function CompassHealth() {
  const { accuracy, disturbed, isOldLocation } = useCompassState();

  let text: string | null = null;
  let warn = true;
  if (disturbed) text = 'Metal or a magnet is nearby. Move away from it, or remove a magnetic case.';
  else if (accuracy != null && accuracy < 2) text = 'The compass needs calibrating. Move your phone in a figure 8 a few times.';
  else {
    warn = false;
    if (isOldLocation) text = 'Using your last known location. Go near a window or outside to update it.';
    else if (accuracy != null) text = `Compass accuracy: ${CALIBRATION[accuracy] ?? 'unknown'}`;
  }

  return (
    <View style={styles.health} accessibilityLiveRegion={warn ? 'polite' : 'none'}>
      {text && <View style={[styles.dot, { backgroundColor: warn ? COLORS.warn : COLORS.aligned }]} />}
      <Text style={[styles.healthText, warn && { color: COLORS.warn }]}>{text}</Text>
    </View>
  );
}

/** A centred explanation with optional buttons, for when there is nothing to show yet. */
export function Message({ title, body, children }: { title: string; body?: string; children?: ReactNode }) {
  return (
    <View style={styles.message}>
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      {body && <Text style={styles.body}>{body}</Text>}
      {children && <View style={styles.actions}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8 },
  health: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 60, paddingHorizontal: 28, paddingBottom: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  healthText: { color: COLORS.muted, fontSize: 14, lineHeight: 20, flexShrink: 1 },
  message: { maxWidth: 360, alignItems: 'center', gap: 12, paddingHorizontal: 8 },
  title: { color: COLORS.text, fontSize: 24, fontWeight: '700', textAlign: 'center' },
  body: { color: COLORS.muted, fontSize: 16, lineHeight: 23, textAlign: 'center' },
  actions: { alignSelf: 'stretch', gap: 12, marginTop: 12 },
});
