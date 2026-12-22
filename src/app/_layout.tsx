import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { CompassProvider } from '../CompassContext';
import { LanguageProvider } from '../LanguageContext';
import { COLORS } from '../theme';

export default function Layout() {
  return (
    <LanguageProvider>
      <CompassProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: COLORS.background } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="city" options={{ presentation: 'modal' }} />
          <Stack.Screen name="contact" options={{ presentation: 'modal' }} />
        </Stack>
      </CompassProvider>
    </LanguageProvider>
  );
}
