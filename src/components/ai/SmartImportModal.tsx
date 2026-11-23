import React, { useRef, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, TextInput, useWindowDimensions, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge, Chip, Icon, IconButton, Row, Text } from '@/components/common/ui';
import { useTheme } from '@/contexts/AppContext';
import { radius } from '@/constants/theme';
import { pickDocument } from '@/services/file.service';
import { AiAttachment, executeAiActions, GeminiContent, sendAiMessage } from '@/services/ai.service';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  attachmentName?: string;
  appliedCount?: number;
  askMode?: 'overwrite_or_add' | 'clarify' | 'none';
}

export function SmartImportModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [history, setHistory] = useState<GeminiContent[]>([]);
  const [input, setInput] = useState('');
  const [attachment, setAttachment] = useState<AiAttachment | null>(null);
  const [busy, setBusy] = useState(false);

  const resetChat = () => {
    setMessages([]);
    setHistory([]);
    setInput('');
    setAttachment(null);
  };

  const handleClose = () => {
    resetChat();
    onClose();
  };

  const attachFile = async (presetPrompt?: string) => {
    try {
      const f = await pickDocument(['image/*', 'application/pdf']);
      if (!f) return;
      const att: AiAttachment = {
        uri: f.uri,
        name: f.name,
        mimeType: f.mimeType || (f.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'),
      };
      if (presetPrompt) {
        await submit(presetPrompt, att);
      } else {
        setAttachment(att);
      }
    } catch (e) {
      setMessages((m) => [
        ...m,
        { id: String(Date.now()), role: 'model', text: e instanceof Error ? e.message : 'Could not attach file.' },
      ]);
    }
  };

  const submit = async (overrideText?: string, overrideAttachment?: AiAttachment | null) => {
    const text = (overrideText ?? input).trim();
    const att = overrideAttachment !== undefined ? overrideAttachment : attachment;
    if ((!text && !att) || busy) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: text || `Uploaded ${att?.name}`,
      attachmentName: att?.name,
    };
    setMessages((m) => [...m, userMsg]);
    if (!overrideText) setInput('');
    if (overrideAttachment === undefined) setAttachment(null);
    setBusy(true);

    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);

    try {
      const { turn, nextHistory } = await sendAiMessage(history, text, att);
      let appliedCount = 0;
      if (turn.actions.length > 0) {
        appliedCount = await executeAiActions(turn.actions);
      }
      setHistory(nextHistory);
      setMessages((m) => [
        ...m,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: turn.reply,
          appliedCount,
          askMode: turn.askMode,
        },
      ]);
    } catch (e) {
      setMessages((m) => [
        ...m,
        {
          id: `e-${Date.now()}`,
          role: 'model',
          text: e instanceof Error ? e.message : 'Something went wrong talking to Gemini.',
        },
      ]);
    } finally {
      setBusy(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  const lastModelMsg = [...messages].reverse().find((m) => m.role === 'model');
  const maxSheetWidth = width >= 680 ? 580 : undefined;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end', alignItems: 'center' }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: maxSheetWidth,
            height: Math.min(height * 0.86, 680),
            backgroundColor: colors.bg,
            borderTopLeftRadius: 22,
            borderTopRightRadius: 22,
            borderWidth: 1,
            borderColor: colors.border,
            paddingBottom: Math.max(insets.bottom, 12),
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <Row
            style={{
              justifyContent: 'space-between',
              paddingHorizontal: 16,
              paddingVertical: 12,
              backgroundColor: colors.card,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}
          >
            <Row gap={8} style={{ flex: 1, minWidth: 0 }}>
              <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="Sparkles" size={17} color={colors.primary} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text variant="heading" numberOfLines={1}>Smart Import</Text>
                <Text variant="caption" muted numberOfLines={1}>Temporary chat · Gemini 3.5 Flash-Lite</Text>
              </View>
            </Row>
            <Row gap={6}>
              {messages.length > 0 ? (
                <Pressable onPress={resetChat} hitSlop={8} accessibilityRole="button" accessibilityLabel="Clear chat" style={{ paddingHorizontal: 8, paddingVertical: 6 }}>
                  <Text variant="label" color={colors.primary}>Clear</Text>
                </Pressable>
              ) : null}
              <IconButton name="X" size={18} onPress={handleClose} accessibilityLabel="Close smart import" />
            </Row>
          </Row>

          {/* Messages */}
          <ScrollView
            ref={scrollRef}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 14, gap: 10, flexGrow: 1 }}
          >
            {messages.length === 0 ? (
              <View style={{ gap: 12, paddingVertical: 12 }}>
                <Text muted>
                  Upload an image or PDF of your timetable or exam schedule, or type a command to add, edit, or delete classes, tasks, exams, and notes.
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  <Chip label="Upload timetable image" icon="FileUp" onPress={() => attachFile('Import this timetable')} />
                  <Chip label="Upload exam schedule" icon="GraduationCap" onPress={() => attachFile('Import these exams')} />
                  <Chip label="Add a task" icon="Plus" onPress={() => setInput('Add an assignment for ')} />
                </View>
              </View>
            ) : (
              messages.map((m) => {
                const isUser = m.role === 'user';
                return (
                  <View
                    key={m.id}
                    style={{
                      alignSelf: isUser ? 'flex-end' : 'flex-start',
                      maxWidth: '88%',
                      backgroundColor: isUser ? colors.primary : colors.card,
                      borderWidth: isUser ? 0 : 1,
                      borderColor: colors.border,
                      borderRadius: 16,
                      paddingHorizontal: 13,
                      paddingVertical: 10,
                      gap: 6,
                    }}
                  >
                    {m.attachmentName ? (
                      <Row gap={6}>
                        <Icon name="Paperclip" size={13} color={isUser ? colors.onPrimary : colors.primary} />
                        <Text variant="caption" color={isUser ? colors.onPrimary : colors.muted} numberOfLines={1} style={{ flexShrink: 1 }}>
                          {m.attachmentName}
                        </Text>
                      </Row>
                    ) : null}
                    <Text color={isUser ? colors.onPrimary : colors.text}>{m.text}</Text>
                    {m.appliedCount && m.appliedCount > 0 ? (
                      <View style={{ alignSelf: 'flex-start', marginTop: 2 }}>
                        <Badge label={`Applied ${m.appliedCount} change${m.appliedCount === 1 ? '' : 's'}`} color={colors.success} />
                      </View>
                    ) : null}
                  </View>
                );
              })
            )}

            {busy ? (
              <Row gap={8} style={{ paddingVertical: 6 }}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text variant="caption" muted>Thinking...</Text>
              </Row>
            ) : null}

            {!busy && lastModelMsg?.askMode === 'overwrite_or_add' ? (
              <Row wrap gap={8} style={{ marginTop: 4 }}>
                <Chip label="Overwrite existing" onPress={() => submit('Overwrite my existing records')} />
                <Chip label="Just add to existing" onPress={() => submit('Just add these to my existing records')} />
              </Row>
            ) : null}
          </ScrollView>

          {/* Attachment preview */}
          {attachment ? (
            <Row
              gap={8}
              style={{
                marginHorizontal: 12,
                marginBottom: 6,
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: radius.md,
                backgroundColor: colors.primarySoft,
              }}
            >
              <Icon name="Paperclip" size={15} color={colors.primary} />
              <Text variant="caption" style={{ flex: 1 }} numberOfLines={1}>{attachment.name}</Text>
              <Pressable onPress={() => setAttachment(null)} hitSlop={10} accessibilityLabel="Remove attachment">
                <Icon name="X" size={15} color={colors.muted} />
              </Pressable>
            </Row>
          ) : null}

          {/* Composer */}
          <Row
            gap={8}
            style={{
              paddingHorizontal: 12,
              paddingTop: 8,
              borderTopWidth: 1,
              borderTopColor: colors.border,
              backgroundColor: colors.card,
            }}
          >
            <IconButton name="Paperclip" onPress={() => attachFile()} accessibilityLabel="Attach timetable or exam image" />
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Ask or describe changes..."
              placeholderTextColor={colors.muted}
              multiline
              style={{
                flex: 1,
                maxHeight: 96,
                backgroundColor: colors.inputBg,
                color: colors.text,
                borderRadius: radius.md,
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 15,
              }}
            />
            <IconButton
              name="ArrowRight"
              onPress={() => submit()}
              color={colors.onPrimary}
              bg={colors.primary}
              accessibilityLabel="Send message"
            />
          </Row>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function SmartImportButton() {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton
        name="Sparkles"
        onPress={() => setOpen(true)}
        color={colors.primary}
        bg={colors.primarySoft}
        accessibilityLabel="Open Smart Import AI assistant"
      />
      <SmartImportModal visible={open} onClose={() => setOpen(false)} />
    </>
  );
}
