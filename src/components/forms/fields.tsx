import React, { useState } from 'react';
import { Platform, Pressable, Text as RNText, TextInput, TextInputProps, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import { Chip, Dot, Icon, Text } from '@/components/common/ui';
import { useTheme } from '@/contexts/AppContext';
import { COURSE_COLORS, radius } from '@/constants/theme';
import { getCourses } from '@/repositories/course.repository';
import { useData } from '@/hooks/useData';
import { formatDate, formatTime, toTimeString } from '@/utils/date';
import type { Course } from '@/types';

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ marginBottom: 16 }}>
      <Text variant="label" muted style={{ marginBottom: 6 }}>{label}</Text>
      {children}
      {error ? <Text variant="caption" color={colors.danger} style={{ marginTop: 5 }}>{error}</Text> : hint ? <Text variant="caption" muted style={{ marginTop: 5 }}>{hint}</Text> : null}
    </View>
  );
}

export function TextField({
  label, error, hint, multiline, ...props
}: TextInputProps & { label: string; error?: string; hint?: string }) {
  const { colors } = useTheme();
  return (
    <Field label={label} error={error} hint={hint}>
      <TextInput
        placeholderTextColor={colors.muted}
        multiline={multiline}
        {...props}
        style={{
          backgroundColor: colors.inputBg, color: colors.text, borderRadius: radius.md, paddingHorizontal: 14,
          paddingVertical: 13, fontSize: 15.5, borderWidth: 1.5, borderColor: error ? colors.danger : 'transparent',
          minHeight: multiline ? 110 : undefined, textAlignVertical: multiline ? 'top' : 'center',
        }}
      />
    </Field>
  );
}

export function OptionChips<T extends string | number>({
  label, options, value, onChange, error,
}: { label: string; options: { value: T; label: string; color?: string }[]; value: T | null; onChange: (v: T) => void; error?: string }) {
  return (
    <Field label={label} error={error}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {options.map((o) => (
          <Chip key={String(o.value)} label={o.label} color={o.color} selected={o.value === value} onPress={() => onChange(o.value)} />
        ))}
      </View>
    </Field>
  );
}

export function ColorPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  const { colors } = useTheme();
  return (
    <Field label="Course colour">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {COURSE_COLORS.map((c) => (
          <Pressable
            key={c}
            onPress={() => onChange(c)}
            accessibilityRole="button"
            accessibilityLabel={`Course color ${c}`}
            accessibilityState={{ selected: value === c }}
            style={{
              width: 44, height: 44, borderRadius: 22, backgroundColor: c, alignItems: 'center', justifyContent: 'center',
              borderWidth: 3, borderColor: value === c ? colors.text : 'transparent',
            }}
          >
            {value === c ? <Icon name="Check" size={18} color="#fff" strokeWidth={3} /> : null}
          </Pressable>
        ))}
      </View>
    </Field>
  );
}

/** Course picker — lists the local courses as chips, with a shortcut to add one if none exist. */
export function CourseSelect({ value, onChange, error, allowAll }: { value: number | null; onChange: (id: number) => void; error?: string; allowAll?: boolean }) {
  const router = useRouter();
  const { colors } = useTheme();
  const { data: courses } = useData<Course[]>(getCourses, []);
  void allowAll;
  return (
    <Field label="Course" error={error}>
      {courses.length === 0 ? (
        <Pressable
          onPress={() => router.push('/courses/form')}
          style={{ backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}
        >
          <Icon name="Plus" size={18} color={colors.primary} />
          <RNText style={{ color: colors.primary, fontWeight: '700', flex: 1 }}>Add a course first</RNText>
        </Pressable>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {courses.map((c) => (
            <Chip key={c.id} label={`${c.course_code} · ${c.course_title}`} color={c.color} selected={value === c.id} onPress={() => onChange(c.id)} />
          ))}
        </View>
      )}
    </Field>
  );
}

type PickerMode = 'date' | 'time' | 'datetime';

/** Cross-platform date / time field. Android uses the imperative dialogs, iOS an inline picker. */
export function DateTimeField({
  label, value, onChange, mode = 'date', error, minimumDate, optional, onClear,
}: {
  label: string; value: Date | null; onChange: (d: Date) => void; mode?: PickerMode; error?: string;
  minimumDate?: Date; optional?: boolean; onClear?: () => void;
}) {
  const { colors, isDark } = useTheme();
  const [open, setOpen] = useState(false);
  const current = value ?? new Date();

  const display = !value
    ? optional ? 'Not set' : 'Select…'
    : mode === 'date' ? formatDate(value)
    : mode === 'time' ? formatTime(toTimeString(value))
    : `${formatDate(value)} · ${formatTime(toTimeString(value))}`;

  const pressed = () => {
    if (Platform.OS === 'android') {
      const pickDate = (base: Date, next?: (d: Date) => void) =>
        DateTimePickerAndroid.open({
          value: base, mode: 'date', minimumDate,
          onChange: (e, d) => { if (e.type === 'set' && d) next ? next(d) : onChange(d); },
        });
      const pickTime = (base: Date, cb: (d: Date) => void) =>
        DateTimePickerAndroid.open({
          value: base, mode: 'time', is24Hour: false,
          onChange: (e, d) => { if (e.type === 'set' && d) cb(d); },
        });
      if (mode === 'date') pickDate(current);
      else if (mode === 'time') pickTime(current, onChange);
      else
        pickDate(current, (date) =>
          pickTime(current, (time) => {
            const merged = new Date(date);
            merged.setHours(time.getHours(), time.getMinutes(), 0, 0);
            onChange(merged);
          })
        );
    } else setOpen((o) => !o);
  };

  return (
    <Field label={label} error={error}>
      <Pressable
        onPress={pressed}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={{
          backgroundColor: colors.inputBg, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 13, minHeight: 48,
          flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderColor: error ? colors.danger : 'transparent',
        }}
      >
        <Icon name={mode === 'time' ? 'Clock' : 'CalendarDays'} size={18} color={colors.primary} />
        <RNText maxFontSizeMultiplier={1.25} numberOfLines={1} style={{ flex: 1, minWidth: 0, fontSize: 15, color: value ? colors.text : colors.muted }}>{display}</RNText>
        {optional && value && onClear ? (
          <Pressable onPress={onClear} hitSlop={13} accessibilityRole="button" accessibilityLabel={`Clear ${label}`}>
            <Icon name="X" size={18} color={colors.muted} />
          </Pressable>
        ) : null}
      </Pressable>
      {Platform.OS === 'ios' && open ? (
        <DateTimePicker
          value={current}
          mode={mode}
          display="spinner"
          themeVariant={isDark ? 'dark' : 'light'}
          minimumDate={minimumDate}
          onChange={(_, d) => d && onChange(d)}
        />
      ) : null}
    </Field>
  );
}

export function FormFooterHint({ color, text }: { color: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 12 }}>
      <Dot color={color} />
      <Text variant="caption" muted>{text}</Text>
    </View>
  );
}
