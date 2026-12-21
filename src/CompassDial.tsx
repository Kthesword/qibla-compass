import { memo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import { KaabaMark } from './KaabaMark';
import { useLanguage } from './LanguageContext';
import { DIAL_LETTERS } from './strings';
import { COLORS } from './theme';

type Props = {
  heading: number;
  /** Qibla bearing from true north; omitted until location is known. */
  qibla?: number | null;
  size: number;
  /** For a dial that never turns: upright letters and no pointer to where the phone faces. */
  fixed?: boolean;
};

const C = 160; // centre in a 320×320 viewBox
const R = 132;

function polar(deg: number, r: number) {
  const a = ((deg - 90) * Math.PI) / 180;
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) };
}

/** The card itself never changes, so only its rotation is updated. */
const Card = memo(function Card({ size, qibla, upright, letters }: { size: number; qibla: number | null; upright: boolean; letters: string[] }) {
  const ticks = [];
  for (let d = 0; d < 360; d += 3) {
    const major = d % 30 === 0;
    const a = polar(d, R);
    const b = polar(d, major ? R - 14 : R - 7);
    ticks.push(
      <Line key={d} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
        stroke={d === 0 ? COLORS.north : major ? COLORS.text : COLORS.muted}
        strokeOpacity={major ? 1 : 0.5} strokeWidth={major ? 2.5 : 1.2} strokeLinecap="round" />,
    );
  }

  const mark = qibla == null ? null : polar(qibla, R + 1);
  const lineEnd = qibla == null ? null : polar(qibla, R - 54);
  const lineStart = qibla == null ? null : polar(qibla, 0);

  return (
    <Svg width={size} height={size} viewBox="0 0 320 320">
      <Circle cx={C} cy={C} r={R + 8} fill={COLORS.surface} stroke={COLORS.line} strokeWidth={1.5} />
      {ticks}
      {[30, 60, 120, 150, 210, 240, 300, 330].map((d) => {
        const p = polar(d, R - 30);
        return (
          <SvgText key={d} x={p.x} y={p.y + 4} fontSize={12} fill={COLORS.muted} textAnchor="middle"
            transform={`rotate(${upright ? 0 : d} ${p.x} ${p.y})`}>{d}</SvgText>
        );
      })}
      {letters.map((label, i) => {
        const d = i * 90;
        const p = polar(d, R - 34);
        return (
          <SvgText key={label} x={p.x} y={p.y + 9} fontSize={26} fontWeight="bold" textAnchor="middle"
            fill={d === 0 ? COLORS.north : COLORS.text} transform={`rotate(${upright ? 0 : d} ${p.x} ${p.y})`}>
            {label}
          </SvgText>
        );
      })}
      {mark && lineStart && lineEnd && (
        <G>
          <Circle cx={C} cy={C} r={5} fill={COLORS.gold} />
          <Line x1={lineStart.x} y1={lineStart.y} x2={lineEnd.x} y2={lineEnd.y}
            stroke={COLORS.gold} strokeWidth={2.5} strokeLinecap="round" />
          <Circle cx={mark.x} cy={mark.y} r={17} fill={COLORS.background} stroke={COLORS.gold} strokeWidth={2} />
          <G transform={`rotate(${qibla} ${mark.x} ${mark.y})`}>
            <KaabaMark x={mark.x} y={mark.y} size={18} color={COLORS.text} band={COLORS.gold} />
          </G>
        </G>
      )}
    </Svg>
  );
});

export function CompassDial({ heading, qibla = null, size, fixed }: Props) {
  const { language } = useLanguage();
  return (
    <View style={{ width: size, height: size }} accessible={false} importantForAccessibility="no-hide-descendants">
      <View style={{ position: 'absolute', transform: [{ rotate: `${-heading}deg` }] }}>
        <Card size={size} qibla={qibla} upright={!!fixed} letters={DIAL_LETTERS[language]} />
      </View>
      {!fixed && (
        <Svg width={size} height={size} viewBox="0 0 320 320" style={{ position: 'absolute' }}>
          <Path d="M160,24 L151,5 Q160,1 169,5 Z" fill={COLORS.text} />
        </Svg>
      )}
    </View>
  );
}
