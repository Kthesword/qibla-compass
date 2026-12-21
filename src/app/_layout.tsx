import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { CompassProvider } from '../CompassContext';
import { COLORS } from '../theme';

export default function Layout() {
  return (
    <CompassProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: COLORS.background } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="city" options={{ presentation: 'modal' }} />
      </Stack>
    </CompassProvider>
  );
}
