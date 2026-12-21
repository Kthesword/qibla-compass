import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { COLORS } from './theme';

type Props = {
  /** Degrees clockwise from the top of the phone. */
  angle: number;
  aligned: boolean;
  size?: number;
};

/** Large arrow that points to the Qibla inside a fixed ring. */
export function QiblaArrow({ angle, aligned, size = 300 }: Props) {
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 300 300" style={{ position: 'absolute' }}>
        <Circle cx={150} cy={150} r={140} fill={aligned ? '#12402D' : COLORS.card}
          stroke={aligned ? COLORS.qibla : COLORS.ring} strokeWidth={aligned ? 6 : 2} />
        <Path d="M150,14 L142,30 L158,30 Z" fill={COLORS.text} />
      </Svg>
      <View style={{ width: size, height: size, transform: [{ rotate: `${angle}deg` }] }}>
        <Svg width={size} height={size} viewBox="0 0 300 300">
          <Path d="M150,42 L208,226 L150,194 L92,226 Z" fill={aligned ? COLORS.qibla : COLORS.text} />
        </Svg>
      </View>
    </View>
  );
}
