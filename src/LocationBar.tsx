import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { nearestCity } from './cities';
import { useCompassState } from './CompassContext';
import { COLORS } from './theme';

/** Shows which place the directions are for; tap to change it. */
export function LocationBar() {
  const { city, coords, permission, locationProblem, isOldLocation } = useCompassState();
  const near = useMemo(
    () => (city || !coords ? null : nearestCity(coords.latitude, coords.longitude)),
    [city, coords],
  );

  let label: string;
  if (city) label = city.name;
  else if (coords) label = (isOldLocation ? 'Last seen ' : '') + (near ? `near ${near.name}` : 'at your GPS location');
  else if (permission === 'denied' || locationProblem) label = 'Choose your city';
  else label = 'Finding your location…';
  label = label[0].toUpperCase() + label.slice(1);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Location: ${label}`}
      accessibilityHint="Opens the list of cities"
      onPress={() => router.push('/city')}
      style={({ pressed }) => [styles.bar, pressed && { opacity: 0.6 }]}>
      <Svg width={18} height={18} viewBox="0 0 24 24">
        <Path fillRule="evenodd" fill={COLORS.gold}
          d="M12,1 a8,8 0 0 1 8,8 c0,6 -8,14 -8,14 s-8,-8 -8,-14 a8,8 0 0 1 8,-8 Z M12,6 a3,3 0 1 0 0,6 a3,3 0 1 0 0,-6 Z" />
      </Svg>
      <Text numberOfLines={1} style={styles.label}>{label}</Text>
      <Svg width={14} height={14} viewBox="0 0 24 24">
        <Path d="M5,9 L12,16 L19,9" fill="none" stroke={COLORS.muted} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, paddingHorizontal: 24 },
  label: { color: COLORS.text, fontSize: 16, fontWeight: '600', flexShrink: 1 },
});
