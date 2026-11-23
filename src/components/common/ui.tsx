import React from 'react';
import {
  ActivityIndicator, Pressable, StyleProp, Text as RNText, TextProps, TextStyle, View, ViewStyle,
} from 'react-native';
import {
  House, CalendarDays, ListTodo, BookOpen, User, Plus, Clock, MapPin, ChevronRight, Check, CircleCheck, Circle, Trash2, Pencil, Bookmark, Search, FileText, Timer, Play, Pause, SkipForward, RotateCcw, GraduationCap, Bell, Moon, Download, Upload, Info, ChartColumn, Flame, TriangleAlert, Paperclip, X, Inbox, Library, ClipboardList, Target, Calendar, Layers, ShieldCheck, Palette, Database, Users, Book, NotebookPen, Hourglass, Trophy, Zap, WifiOff, Share2, ExternalLink, FileUp, History, Square, Sun, Smartphone, CalendarClock, Award, TrendingUp, Building2, Eye, Coffee, Link2, Settings, BellRing, Save, Lightbulb, Sparkles, ArrowRight, ChevronLeft, ArrowUpDown,
} from 'lucide-react-native';
import { useTheme } from '@/contexts/AppContext';
import { radius } from '@/constants/theme';

const Icons = {
  House, CalendarDays, ListTodo, BookOpen, User, Plus, Clock, MapPin, ChevronRight, Check, CircleCheck, Circle, Trash2, Pencil, Bookmark, Search, FileText, Timer, Play, Pause, SkipForward, RotateCcw, GraduationCap, Bell, Moon, Download, Upload, Info, ChartColumn, Flame, TriangleAlert, Paperclip, X, Inbox, Library, ClipboardList, Target, Calendar, Layers, ShieldCheck, Palette, Database, Users, Book, NotebookPen, Hourglass, Trophy, Zap, WifiOff, Share2, ExternalLink, FileUp, History, Square, Sun, Smartphone, CalendarClock, Award, TrendingUp, Building2, Eye, Coffee, Link2, Settings, BellRing, Save, Lightbulb, Sparkles, ArrowRight, ChevronLeft, ArrowUpDown,
};

export type IconName = keyof typeof Icons;

export function Icon({ name, size = 20, color, strokeWidth = 2 }: { name: IconName; size?: number; color?: string; strokeWidth?: number }) {
  const { colors } = useTheme();
  const Cmp = Icons[name] as unknown as React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  return <Cmp size={size} color={color ?? colors.text} strokeWidth={strokeWidth} />;
}

type Variant = 'hero' | 'title' | 'heading' | 'body' | 'caption' | 'label';
const VARIANTS: Record<Variant, TextStyle> = {
  hero: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  title: { fontSize: 21, fontWeight: '700', letterSpacing: -0.3 },
  heading: { fontSize: 16.5, fontWeight: '700' },
  body: { fontSize: 15, fontWeight: '400', lineHeight: 21 },
  caption: { fontSize: 12.5, fontWeight: '400' },
  label: { fontSize: 13.5, fontWeight: '600' },
};

export function Text({
  variant = 'body', color, muted, style, maxFontSizeMultiplier = 1.35, ...props
}: TextProps & { variant?: Variant; color?: string; muted?: boolean }) {
  const { colors } = useTheme();
  return (
    <RNText
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      {...props}
      style={[VARIANTS[variant], { color: color ?? (muted ? colors.muted : colors.text) }, style]}
    />
  );
}

export function Card({
  children, style, onPress, accessibilityLabel,
}: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; accessibilityLabel?: string }) {
  const { colors } = useTheme();
  const base: ViewStyle = {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 15,
    borderWidth: 1,
    borderColor: colors.border,
  };
  if (onPress)
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [base, { opacity: pressed ? 0.85 : 1 }, style]}
      >
        {children}
      </Pressable>
    );
  return <View style={[base, style]}>{children}</View>;
}

export function Button({
  title, onPress, variant = 'primary', icon, loading, disabled, small, style, accessibilityLabel,
}: {
  title: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  icon?: IconName; loading?: boolean; disabled?: boolean; small?: boolean; style?: StyleProp<ViewStyle>; accessibilityLabel?: string;
}) {
  const { colors } = useTheme();
  const bg = variant === 'primary' ? colors.primary : variant === 'danger' ? colors.danger
    : variant === 'secondary' ? colors.primarySoft : 'transparent';
  const fg = variant === 'primary' ? colors.onPrimary : variant === 'danger' ? '#FFFFFF'
    : variant === 'secondary' ? colors.primary : colors.muted;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      style={({ pressed }) => [
        {
          backgroundColor: bg, borderRadius: radius.md,
          minHeight: small ? 44 : 48,
          paddingVertical: small ? 10 : 13, paddingHorizontal: small ? 14 : 18,
          flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : icon ? <Icon name={icon} size={small ? 16 : 18} color={fg} /> : null}
      <RNText maxFontSizeMultiplier={1.25} style={{ color: fg, fontWeight: '700', fontSize: small ? 13.5 : 15 }} numberOfLines={1}>
        {title}
      </RNText>
    </Pressable>
  );
}

export function IconButton({
  name, onPress, color, bg, size = 20, accessibilityLabel,
}: { name: IconName; onPress: () => void; color?: string; bg?: string; size?: number; accessibilityLabel?: string }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? name}
      style={({ pressed }) => ({
        width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
        backgroundColor: bg ?? colors.inputBg, opacity: pressed ? 0.7 : 1,
      })}
    >
      <Icon name={name} size={size} color={color ?? colors.text} />
    </Pressable>
  );
}

export function Chip({
  label, selected, onPress, color, icon,
}: { label: string; selected?: boolean; onPress?: () => void; color?: string; icon?: IconName }) {
  const { colors } = useTheme();
  const tint = color ?? colors.primary;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={onPress ? { selected: !!selected } : undefined}
      accessibilityLabel={label}
      style={{
        flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40,
        paddingVertical: 8, paddingHorizontal: 13, borderRadius: radius.pill, borderWidth: 1.5,
        borderColor: selected ? tint : colors.border, backgroundColor: selected ? colors.primarySoft : colors.card,
      }}
    >
      {color && !icon ? <Dot color={tint} size={8} /> : null}
      {icon ? <Icon name={icon} size={14} color={selected ? tint : colors.muted} /> : null}
      <RNText maxFontSizeMultiplier={1.25} style={{ color: selected ? colors.text : colors.muted, fontWeight: selected ? '700' : '600', fontSize: 13 }}>
        {label}
      </RNText>
    </Pressable>
  );
}

export function Badge({ label, color }: { label: string; color: string }) {
  const { colors } = useTheme();
  return (
    <View style={{
      flexDirection: 'row', alignItems: 'center', gap: 5,
      backgroundColor: colors.inputBg, paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill,
      maxWidth: '100%',
    }}>
      <Dot color={color} size={7} />
      <RNText maxFontSizeMultiplier={1.2} style={{ color: colors.text, fontSize: 11.5, fontWeight: '600', flexShrink: 1 }} numberOfLines={1}>
        {label}
      </RNText>
    </View>
  );
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 22, marginBottom: 10 }}>
      <Text variant="heading" style={{ flex: 1, minWidth: 0 }} numberOfLines={1}>{title}</Text>
      {action ? (
        <Pressable onPress={onAction} hitSlop={12} accessibilityRole="button" accessibilityLabel={action} style={{ minHeight: 32, justifyContent: 'center' }}>
          <RNText maxFontSizeMultiplier={1.25} style={{ color: colors.primary, fontWeight: '600', fontSize: 13.5 }}>{action}</RNText>
        </Pressable>
      ) : null}
    </View>
  );
}

export function EmptyState({
  icon = 'Inbox', title, message, actionLabel, onAction,
}: { icon?: IconName; title: string; message?: string; actionLabel?: string; onAction?: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 24, paddingHorizontal: 16, gap: 8 }}>
      <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 4 }}>
        <Icon name={icon} size={24} color={colors.primary} />
      </View>
      <Text variant="heading" style={{ textAlign: 'center' }}>{title}</Text>
      {message ? <Text muted style={{ textAlign: 'center', maxWidth: 300 }}>{message}</Text> : null}
      {actionLabel && onAction ? <Button title={actionLabel} onPress={onAction} small style={{ marginTop: 8 }} /> : null}
    </View>
  );
}

export function ProgressBar({ value, color, height = 8 }: { value: number; color?: string; height?: number }) {
  const { colors } = useTheme();
  const pct = Math.max(0, Math.min(100, value));
  return (
    <View style={{ height, borderRadius: height, backgroundColor: colors.inputBg, overflow: 'hidden' }}>
      <View style={{ width: `${pct}%`, height: '100%', borderRadius: height, backgroundColor: color ?? colors.primary }} />
    </View>
  );
}

export function Row({ children, style, gap = 10, wrap }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number; wrap?: boolean }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap, flexWrap: wrap ? 'wrap' : 'nowrap' }, style]}>{children}</View>;
}

export function Fab({ onPress, icon = 'Plus', label }: { onPress: () => void; icon?: IconName; label?: string }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label ? `Add ${label}` : 'Add'}
      style={({ pressed }) => ({
        position: 'absolute', right: 18, bottom: 22, backgroundColor: colors.primary, borderRadius: radius.pill,
        paddingHorizontal: label ? 18 : 0, minWidth: 56, height: 56,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
        shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 6,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <Icon name={icon} size={22} color={colors.onPrimary} />
      {label ? <RNText maxFontSizeMultiplier={1.2} style={{ color: colors.onPrimary, fontWeight: '700', fontSize: 15 }}>{label}</RNText> : null}
    </Pressable>
  );
}

export function Segmented<T extends string>({
  options, value, onChange,
}: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: colors.inputBg, borderRadius: radius.md, padding: 4, gap: 4 }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={o.label}
            style={{
              flex: 1, minHeight: 38, paddingVertical: 8, paddingHorizontal: 4, borderRadius: radius.sm,
              alignItems: 'center', justifyContent: 'center', backgroundColor: active ? colors.card : 'transparent',
            }}
          >
            <RNText maxFontSizeMultiplier={1.2} style={{ fontSize: 12.5, fontWeight: '700', color: active ? colors.primary : colors.muted }} numberOfLines={1}>
              {o.label}
            </RNText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Dot({ color, size = 10 }: { color: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, flexShrink: 0 }} />;
}

/** Clean grouped list row without box-inside-box borders. */
export function ListRow({
  icon, iconColor, title, subtitle, right, onPress, last,
}: {
  icon?: IconName; iconColor?: string; title: string; subtitle?: string; right?: React.ReactNode; onPress?: () => void; last?: boolean;
}) {
  const { colors } = useTheme();
  const content = (
    <View style={{
      flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, paddingHorizontal: 14,
      minHeight: 52, borderBottomWidth: last ? 0 : 1, borderBottomColor: colors.border,
    }}>
      {icon ? <Icon name={icon} size={20} color={iconColor ?? colors.primary} /> : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text variant="label" style={{ fontSize: 15 }} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text variant="caption" muted numberOfLines={2}>{subtitle}</Text> : null}
      </View>
      {right ?? (onPress ? <Icon name="ChevronRight" size={18} color={colors.muted} /> : null)}
    </View>
  );
  if (onPress) {
    return (
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
        {content}
      </Pressable>
    );
  }
  return content;
}
