import type { ColorValue } from 'react-native';
import { G, Rect } from 'react-native-svg';
import { COLORS } from './theme';

type Props = { x: number; y: number; size: number; color?: ColorValue; band?: ColorValue };

/** The Kaaba with its gold band, centred on (x, y). Use inside an Svg. */
export function KaabaMark({ x, y, size, color = '#050807', band = COLORS.gold }: Props) {
  const u = size / 10;
  return (
    <G x={x} y={y}>
      <Rect x={-4.5 * u} y={-4.5 * u} width={9 * u} height={9 * u} rx={0.8 * u} fill={color} />
      <Rect x={-4.5 * u} y={-2.6 * u} width={9 * u} height={1.3 * u} fill={band} />
      <Rect x={1 * u} y={0.6 * u} width={1.9 * u} height={3.9 * u} fill={band} />
    </G>
  );
}
