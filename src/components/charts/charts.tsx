import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { Row, Text } from '@/components/common/ui';
import { useTheme } from '@/contexts/AppContext';
import { formatDuration } from '@/utils/date';

/** Vertical bar chart (e.g. weekly study hours). Pure Views, no chart dependency. */
export function BarChart({
  data, height = 140, color, highlightLast = true, format = (v: number) => formatDuration(v),
}: {
  data: { label: string; value: number }[];
  height?: number;
  color?: string;
  highlightLast?: boolean;
  format?: (v: number) => string;
}) {
  const { colors } = useTheme();
  const max = Math.max(1, ...data.map((d) => d.value));
  const tint = color ?? colors.primary;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: height + 40 }}>
      {data.map((d, i) => {
        const h = d.value > 0 ? Math.max(6, (d.value / max) * height) : 4;
        const last = highlightLast && i === data.length - 1;
        return (
          <View key={`${d.label}-${i}`} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
            <Text variant="caption" muted style={{ fontSize: 10, marginBottom: 4 }}>{d.value > 0 ? format(d.value) : ''}</Text>
            <View style={{ width: '100%', maxWidth: 34, height: h, borderRadius: 8, backgroundColor: d.value > 0 ? (last ? tint : tint + '99') : colors.inputBg }} />
            <Text variant="caption" muted style={{ marginTop: 6, fontWeight: last ? '700' : '400' }}>{d.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

/** Donut chart with a centre label. */
export function DonutChart({
  segments, size = 150, thickness = 18, centerLabel, centerSub,
}: {
  segments: { value: number; color: string }[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerSub?: string;
}) {
  const { colors } = useTheme();
  const total = segments.reduce((s, x) => s + x.value, 0);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.inputBg} strokeWidth={thickness} fill="none" />
          {total > 0 &&
            segments.filter((s) => s.value > 0).map((s, i) => {
              const len = (s.value / total) * c;
              const el = (
                <Circle
                  key={i} cx={size / 2} cy={size / 2} r={r} stroke={s.color} strokeWidth={thickness} fill="none"
                  strokeDasharray={`${Math.max(0, len - 2)} ${c - Math.max(0, len - 2)}`} strokeDashoffset={-offset}
                />
              );
              offset += len;
              return el;
            })}
        </G>
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center' }}>
        {centerLabel ? <Text variant="title">{centerLabel}</Text> : null}
        {centerSub ? <Text variant="caption" muted>{centerSub}</Text> : null}
      </View>
    </View>
  );
}

/** Circular progress ring (used by the focus timer and completion rates). */
export function ProgressRing({
  progress, size = 260, thickness = 14, color, children,
}: { progress: number; size?: number; thickness?: number; color?: string; children?: React.ReactNode }) {
  const { colors } = useTheme();
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, progress));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.inputBg} strokeWidth={thickness} fill="none" />
          <Circle
            cx={size / 2} cy={size / 2} r={r} stroke={color ?? colors.primary} strokeWidth={thickness} fill="none"
            strokeLinecap="round" strokeDasharray={`${c * p} ${c}`}
          />
        </G>
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center' }}>{children}</View>
    </View>
  );
}

/** Horizontal bars for distribution charts (study time per course). */
export function HorizontalBars({
  items, format = (v: number) => formatDuration(v),
}: { items: { label: string; value: number; color: string }[]; format?: (v: number) => string }) {
  const { colors } = useTheme();
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <View style={{ gap: 12 }}>
      {items.map((i) => (
        <View key={i.label} style={{ gap: 5 }}>
          <Row wrap style={{ justifyContent: 'space-between' }}>
            <Text variant="label" style={{ flex: 1, minWidth: 0 }} numberOfLines={1}>{i.label}</Text>
            <Text variant="caption" muted>{format(i.value)}</Text>
          </Row>
          <View style={{ height: 10, borderRadius: 5, backgroundColor: colors.inputBg, overflow: 'hidden' }}>
            <View style={{ width: `${(i.value / max) * 100}%`, height: '100%', backgroundColor: i.color, borderRadius: 5 }} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Strip of daily activity cells (last N days), darker = more study time. */
export function ActivityStrip({ days }: { days: { date: string; minutes: number }[] }) {
  const { colors } = useTheme();
  const max = Math.max(1, ...days.map((d) => d.minutes));
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
      {days.map((d) => (
        <View
          key={d.date}
          style={{
            width: 20, height: 20, borderRadius: 6,
            backgroundColor: d.minutes === 0 ? colors.inputBg : colors.primary,
            opacity: d.minutes === 0 ? 1 : 0.25 + 0.75 * (d.minutes / max),
          }}
        />
      ))}
    </View>
  );
}

export function Legend({ items }: { items: { label: string; color: string; value?: string }[] }) {
  return (
    <View style={{ gap: 8 }}>
      {items.map((i) => (
        <Row key={i.label} gap={8}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: i.color, flexShrink: 0 }} />
          <Text variant="caption" style={{ flex: 1, minWidth: 0 }} numberOfLines={1}>{i.label}</Text>
          {i.value ? <Text variant="label">{i.value}</Text> : null}
        </Row>
      ))}
    </View>
  );
}
