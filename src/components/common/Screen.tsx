import React from 'react';
import {
  KeyboardAvoidingView, Platform, RefreshControlProps, ScrollView, StyleProp, useWindowDimensions, View, ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/contexts/AppContext';
import { Text } from './ui';

/**
 * Standard responsive screen wrapper.
 * Adapts horizontal padding on compact phones (<360px) and caps content width on tablets (>=680px).
 */
export function Screen({
  children, tab, title, subtitle, right, fab, contentStyle, refreshControl, noScroll,
}: {
  children: React.ReactNode;
  tab?: boolean;
  title?: string;
  subtitle?: string;
  right?: React.ReactNode;
  fab?: React.ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  noScroll?: boolean;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const horizontal = width < 360 ? 14 : width >= 680 ? 24 : 18;
  const maxWidth = width >= 680 ? 680 : undefined;

  const header = tab ? (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14, paddingTop: 4 }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text variant="hero" numberOfLines={2}>{title}</Text>
        {subtitle ? <Text muted style={{ marginTop: 2 }} numberOfLines={2}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  ) : null;

  const containerStyle: ViewStyle = {
    paddingHorizontal: horizontal,
    paddingTop: tab ? insets.top + 12 : 16,
    paddingBottom: 110 + (tab ? 0 : insets.bottom),
    width: '100%',
    maxWidth,
    alignSelf: 'center',
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {noScroll ? (
        <View style={[{ flex: 1 }, containerStyle, contentStyle]}>{header}{children}</View>
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={refreshControl}
          contentContainerStyle={[containerStyle, contentStyle]}
        >
          {header}
          {children}
        </ScrollView>
      )}
      {fab}
    </KeyboardAvoidingView>
  );
}
