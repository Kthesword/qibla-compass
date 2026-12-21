import { View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { KaabaMark } from './KaabaMark';
import { COLORS } from './theme';

type Props = {
  /** Degrees clockwise from the top of the phone. */
  angle: number;
  aligned: boolean;
  size: number;
};

/** Large arrow to the Kaaba. The target at the top is where the phone faces. */
export function QiblaArrow({ angle, aligned, size }: Props) {
  const accent = aligned ? COLORS.aligned : COLORS.gold;
  return (
    <View style={{ width: size, height: size }} accessible={false} importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 320 320" style={{ position: 'absolute' }}>
        <Circle cx={160} cy={160} r={132} fill={aligned ? COLORS.alignedDeep : COLORS.surface}
          stroke={aligned ? COLORS.aligned : COLORS.line} strokeWidth={aligned ? 4 : 1.5} />
        {/* Target: bring the Kaaba here */}
        <Circle cx={160} cy={28} r={25} fill={COLORS.background}
          stroke={aligned ? COLORS.aligned : COLORS.muted} strokeWidth={2} strokeDasharray={aligned ? undefined : '5 5'} />
      </Svg>
      <View style={{ transform: [{ rotate: `${angle}deg` }] }}>
        <Svg width={size} height={size} viewBox="0 0 320 320">
          <Path d="M160,72 L205,222 L160,196 L115,222 Z" fill={accent} strokeLinejoin="round" stroke={accent} strokeWidth={6} />
          <G>
            <Circle cx={160} cy={28} r={19} fill={COLORS.background} stroke={accent} strokeWidth={2} />
            <KaabaMark x={160} y={28} size={20} color={COLORS.text} band={accent} />
          </G>
        </Svg>
      </View>
    </View>
  );
}
