import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { useCompassState } from './CompassContext';
import { useLanguage } from './LanguageContext';
import { LocationBar } from './LocationBar';
import { COLORS } from './theme';

/** Dial size that leaves room for the text on small phones and tablets. */
export function useDialSize() {
  const { width, height } = useWindowDimensions();
  return Math.round(Math.min(width - 32, height * 0.46, 460));
}

/** Screen frame: the place in use on top, compass health at the bottom. */
export function CompassScreen({ children, live }: { children: ReactNode; live: boolean }) {
  const insets = useSafeAreaInsets();
  const { direction } = useLanguage();
  return (
    <View style={[styles.screen, direction, { paddingTop: insets.top + 8 }]}>
      <View style={styles.top}>
        <ContactButton />
        <LocationBar />
        <LanguageButton />
      </View>
      <ScrollView contentContainerStyle={styles.content} alwaysBounceVertical={false}>
        {children}
      </ScrollView>
      {live && <CompassHealth />}
    </View>
  );
}

function ContactButton() {
  const { t } = useLanguage();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.contact}
      onPress={() => router.push('/contact')}
      style={({ pressed }) => [styles.side, pressed && { opacity: 0.6 }]}>
      <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={COLORS.gold} strokeWidth={1.8} strokeLinejoin="round">
        <Rect x={3} y={5} width={18} height={14} rx={2.5} />
        <Path d="M4,7 L12,13 L20,7" strokeLinecap="round" />
      </Svg>
    </Pressable>
  );
}

/** Switches between the app's two languages; labelled in the other one. */
function LanguageButton() {
  const { language, setLanguage } = useLanguage();
  const arabic = language === 'ar';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={arabic ? 'English' : 'العربية'}
      onPress={() => setLanguage(arabic ? 'en' : 'ar')}
      style={({ pressed }) => [styles.side, pressed && { opacity: 0.6 }]}>
      <Text maxFontSizeMultiplier={1.3} style={styles.language}>{arabic ? 'EN' : 'عربي'}</Text>
    </Pressable>
  );
}

/** One line on how far to trust the compass, worst problem first. */
function CompassHealth() {
  const { accuracy, disturbed, isOldLocation } = useCompassState();
  const { t } = useLanguage();

  let text: string | null = null;
  let warn = true;
  if (disturbed) text = t.disturbed;
  else if (accuracy != null && accuracy < 2) text = t.calibrate;
  else {
    warn = false;
    if (isOldLocation) text = t.oldLocation;
    else if (accuracy != null) text = t.accuracy[accuracy] ?? null;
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
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 },
  side: { width: 60, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  language: { color: COLORS.gold, fontSize: 16, fontWeight: '600' },
  content: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8 },
  health: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 60, paddingHorizontal: 28, paddingBottom: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  healthText: { color: COLORS.muted, fontSize: 14, lineHeight: 20, flexShrink: 1 },
  message: { maxWidth: 360, alignItems: 'center', gap: 12, paddingHorizontal: 8 },
  title: { color: COLORS.text, fontSize: 24, fontWeight: '700', textAlign: 'center' },
  body: { color: COLORS.muted, fontSize: 16, lineHeight: 23, textAlign: 'center' },
  actions: { alignSelf: 'stretch', gap: 12, marginTop: 12 },
});
