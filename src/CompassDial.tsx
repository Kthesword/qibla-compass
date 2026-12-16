import { useRef } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';
import { unwrapAngle } from './heading';

type Props = {
  heading: number;
  /** Qibla bearing from true north; omitted until location is known. */
  qibla?: number | null;
  size?: number;
};

const C = 150; // centre in a 300×300 viewBox
const R = 140;

const COLORS = {
  ring: '#2A3340',
  tick: '#8A96A6',
  major: '#E6EDF5',
  north: '#FF5A4E',
  qibla: '#2BB673',
};

const CARDINALS: [number, string][] = [[0, 'N'], [90, 'E'], [180, 'S'], [270, 'W']];

function polar(deg: number, r: number) {
  const a = ((deg - 90) * Math.PI) / 180;
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) };
}

export function CompassDial({ heading, qibla, size = 300 }: Props) {
  // Keep the rotation continuous so the dial never spins the long way round.
  const rotation = useRef(-heading);
  rotation.current = unwrapAngle(rotation.current, -heading);

  const ticks = [];
  for (let d = 0; d < 360; d += 5) {
    const major = d % 30 === 0;
    const a = polar(d, R);
    const b = polar(d, major ? R - 16 : R - 8);
    ticks.push(
      <Line key={d} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
        stroke={d === 0 ? COLORS.north : major ? COLORS.major : COLORS.tick}
        strokeWidth={major ? 2.5 : 1.2} />,
    );
  }

  const degreeLabels = [30, 60, 120, 150, 210, 240, 300, 330].map((d) => {
    const p = polar(d, R - 30);
    return (
      <SvgText key={d} x={p.x} y={p.y + 4} fontSize={11} fill={COLORS.tick} textAnchor="middle"
        transform={`rotate(${d} ${p.x} ${p.y})`}>{d}</SvgText>
    );
  });

  const cardinals = CARDINALS.map(([d, label]) => {
    const p = polar(d, R - 34);
    return (
      <SvgText key={label} x={p.x} y={p.y + 8} fontSize={24} fontWeight="bold" textAnchor="middle"
        fill={d === 0 ? COLORS.north : COLORS.major} transform={`rotate(${d} ${p.x} ${p.y})`}>
        {label}
      </SvgText>
    );
  });

  let qiblaMarker = null;
  if (qibla != null) {
    const tip = polar(qibla, R - 4);
    const l = polar(qibla - 4, R - 22);
    const r = polar(qibla + 4, R - 22);
    const dot = polar(qibla, R - 58);
    qiblaMarker = (
      <G>
        <Path d={`M${tip.x},${tip.y} L${l.x},${l.y} L${r.x},${r.y} Z`} fill={COLORS.qibla} />
        <Circle cx={dot.x} cy={dot.y} r={9} fill={COLORS.qibla} />
        <Path d={`M${dot.x - 4},${dot.y - 3} h8 v7 h-8 Z`} fill="#0F1620" />
      </G>
    );
  }

  return (
    <View style={{ width: size, height: size }}>
      {/* Rotating card */}
      <View style={{ position: 'absolute', width: size, height: size, transform: [{ rotate: `${rotation.current}deg` }] }}>
        <Svg width={size} height={size} viewBox="0 0 300 300">
          <Circle cx={C} cy={C} r={R + 6} fill="#0F1620" stroke={COLORS.ring} strokeWidth={2} />
          {ticks}
          {degreeLabels}
          {cardinals}
          {qiblaMarker}
        </Svg>
      </View>
      {/* Fixed lubber line: where the phone is pointing */}
      <Svg width={size} height={size} viewBox="0 0 300 300" style={{ position: 'absolute' }}>
        <Path d="M150,0 L142,16 L158,16 Z" fill={COLORS.major} />
        <Line x1={C - 10} y1={C} x2={C + 10} y2={C} stroke={COLORS.tick} strokeWidth={1} />
        <Line x1={C} y1={C - 10} x2={C} y2={C + 10} stroke={COLORS.tick} strokeWidth={1} />
      </Svg>
    </View>
  );
}
