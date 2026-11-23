import React from 'react';
import { Image, Platform, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Screen } from '@/components/common/Screen';
import { Badge, Button, Card, Icon, Row, Text } from '@/components/common/ui';
import { useTheme } from '@/contexts/AppContext';
import { useData } from '@/hooks/useData';
import { deleteMaterial, getMaterialById } from '@/services/notes.service';
import { fileExists, isPdf, openExternally } from '@/services/file.service';
import { formatBytes, formatDateTime } from '@/utils/date';
import { confirmAction, showError } from '@/utils/feedback';

/** Material viewer: PDFs render inline on iOS; elsewhere files open in the system viewer. */
export default function MaterialViewer() {
  const router = useRouter();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const mid = Number(id);
  const { data: m, loading } = useData(() => getMaterialById(mid), null, [mid]);

  if (!m) return <Screen><Stack.Screen options={{ title: 'Material' }} /><Text muted>{loading ? 'Loading…' : 'This material no longer exists.'}</Text></Screen>;

  const exists = fileExists(m.file_uri);
  const pdf = isPdf(m.file_type, m.file_name);
  const image = m.file_type.startsWith('image/');
  const inlinePdf = pdf && exists && Platform.OS === 'ios';

  const open = () => openExternally(m.file_uri, m.file_type).catch(showError);
  const remove = () =>
    confirmAction({
      title: 'Delete material?', message: 'The file will be removed from this device.', confirmLabel: 'Delete', destructive: true,
      onConfirm: async () => { await deleteMaterial(mid); router.back(); },
    });

  return (
    <Screen noScroll={inlinePdf} contentStyle={inlinePdf ? { paddingBottom: 12 } : undefined}>
      <Stack.Screen options={{ title: m.title }} />
      {inlinePdf ? (
        <View style={{ flex: 1, gap: 12 }}>
          <View style={{ flex: 1, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: colors.border }}>
            <WebView source={{ uri: m.file_uri }} originWhitelist={['*']} allowFileAccess allowingReadAccessToURL={m.file_uri} style={{ flex: 1 }} />
          </View>
          <Row gap={10}>
            <Button title="Open in…" variant="secondary" icon="ExternalLink" onPress={open} style={{ flex: 1 }} />
            <Button title="Delete" variant="danger" icon="Trash2" onPress={remove} style={{ flex: 1 }} />
          </Row>
        </View>
      ) : (
        <>
          {image && exists ? <Image source={{ uri: m.file_uri }} resizeMode="contain" style={{ width: '100%', height: 320, borderRadius: 16, marginBottom: 14 }} /> : null}
          <Card style={{ gap: 12 }}>
            <Row gap={12}>
              <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="FileText" size={26} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="heading" numberOfLines={2}>{m.title}</Text>
                <Text variant="caption" muted>{m.course_code} · {m.course_title}</Text>
              </View>
            </Row>
            <Text variant="caption" muted>{m.file_name} · {formatBytes(m.file_size)} · Added {formatDateTime(m.created_at)}</Text>
            {!exists ? <Badge label="This file is missing from the device storage" color={colors.danger} /> : null}
          </Card>
          <View style={{ gap: 10, marginTop: 20 }}>
            {exists ? <Button title={pdf ? 'Open PDF' : 'Open file'} icon="ExternalLink" onPress={open} /> : null}
            <Button title="Delete material" variant="danger" icon="Trash2" onPress={remove} />
          </View>
        </>
      )}
    </Screen>
  );
}
