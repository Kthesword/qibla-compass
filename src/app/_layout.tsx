import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Svg, { Circle, Path } from 'react-native-svg';
import { CompassProvider } from '../CompassContext';
import { COLORS } from '../theme';

export default function Layout() {
  return (
    <CompassProvider>
      <StatusBar style="light" />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: COLORS.qibla,
          tabBarInactiveTintColor: COLORS.muted,
          tabBarStyle: { backgroundColor: COLORS.card, borderTopColor: COLORS.ring },
        }}>
        <Tabs.Screen
          name="index"
          options={{
            title: 'Compass',
            tabBarIcon: ({ color, size }) => (
              <Svg width={size} height={size} viewBox="0 0 24 24">
                <Circle cx={12} cy={12} r={10} fill="none" stroke={color} strokeWidth={2} />
                <Path d="M12,5 L15,12 L12,19 L9,12 Z" fill={color} />
              </Svg>
            ),
          }}
        />
        <Tabs.Screen
          name="qibla"
          options={{
            title: 'Qibla',
            tabBarIcon: ({ color, size }) => (
              <Svg width={size} height={size} viewBox="0 0 24 24">
                <Path d="M12,2 L20,21 L12,17 L4,21 Z" fill={color} />
              </Svg>
            ),
          }}
        />
      </Tabs>
    </CompassProvider>
  );
}
