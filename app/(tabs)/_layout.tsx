import React, { useState } from 'react';
import { Tabs } from 'expo-router';
import { Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconName } from '@/components/common/ui';
import { SmartImportModal } from '@/components/ai/SmartImportModal';
import { useTheme } from '@/contexts/AppContext';

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Today', icon: 'House' },
  { name: 'schedule', title: 'Schedule', icon: 'CalendarDays' },
  { name: 'ai', title: 'AI', icon: 'Sparkles' },
  { name: 'tasks', title: 'Tasks', icon: 'ListTodo' },
  { name: 'courses', title: 'Courses', icon: 'Library' },
];

export default function TabLayout() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [aiOpen, setAiOpen] = useState(false);
  const bottomPad = Platform.OS === 'android' ? Math.max(insets.bottom, 8) : insets.bottom;

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.muted,
          tabBarAllowFontScaling: false,
          tabBarLabelStyle: { fontSize: 11.5, fontWeight: '600' },
          tabBarStyle: {
            backgroundColor: colors.tabBar,
            borderTopColor: colors.border,
            height: 60 + bottomPad,
            paddingTop: 6,
            paddingBottom: bottomPad,
          },
        }}
      >
        {TABS.map((t) =>
          t.name === 'ai' ? (
            <Tabs.Screen
              key={t.name}
              name={t.name}
              options={{
                title: '',
                tabBarLabel: () => null,
                tabBarButton: () => (
                  <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                    <Pressable
                      onPress={() => setAiOpen(true)}
                      accessibilityRole="button"
                      accessibilityLabel="Open Smart Import AI assistant"
                      style={({ pressed }) => ({
                        width: 54,
                        height: 54,
                        borderRadius: 27,
                        marginTop: -22,
                        backgroundColor: colors.primary,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderWidth: 3,
                        borderColor: colors.tabBar,
                        shadowColor: '#000',
                        shadowOpacity: 0.25,
                        shadowRadius: 8,
                        shadowOffset: { width: 0, height: 3 },
                        elevation: 6,
                        opacity: pressed ? 0.85 : 1,
                      })}
                    >
                      <Icon name="Sparkles" size={24} color={colors.onPrimary} strokeWidth={2.3} />
                    </Pressable>
                  </View>
                ),
              }}
            />
          ) : (
            <Tabs.Screen
              key={t.name}
              name={t.name}
              options={{
                title: t.title,
                tabBarIcon: ({ color, focused }) => <Icon name={t.icon} size={22} color={color as string} strokeWidth={focused ? 2.5 : 2} />,
              }}
            />
          )
        )}
        <Tabs.Screen name="study" options={{ href: null }} />
      </Tabs>
      <SmartImportModal visible={aiOpen} onClose={() => setAiOpen(false)} />
    </>
  );
}
