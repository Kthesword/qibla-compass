import { Tabs } from 'expo-router';
import Svg, { Circle, Path } from 'react-native-svg';
import { KaabaMark } from '../../KaabaMark';
import { COLORS } from '../../theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.gold,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarStyle: { backgroundColor: COLORS.background, borderTopColor: COLORS.line },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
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
              <KaabaMark x={12} y={12} size={20} color={color} band={COLORS.background} />
            </Svg>
          ),
        }}
      />
    </Tabs>
  );
}
