import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../Button';
import { useCompassState } from '../CompassContext';
import { Message } from '../CompassScreen';
import { MAX_MESSAGE, MAX_REPLY_TO, newDraft, parseDraft, phoneDetails, sendMessage, TOPICS, type Draft, type SendResult } from '../contact';
import { useLanguage } from '../LanguageContext';
import { loadJson, saveJson } from '../storage';
import { COLORS } from '../theme';

const FILE = 'message.json';

export default function Contact() {
  const { t, rtl, direction } = useLanguage();
  const { heading, headingProblem, accuracy } = useCompassState();
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState(() => loadJson(FILE, parseDraft) ?? newDraft());
  const [status, setStatus] = useState<'writing' | 'sending' | SendResult>('writing');
  const details = phoneDetails(headingProblem ?? (heading == null ? 'no reading' : accuracy == null ? 'working' : `accuracy ${accuracy} of 3`));
  const sending = status === 'sending';

  const edit = (changes: Partial<Draft>) => {
    setDraft(newDraft({ ...draft, ...changes }));
    setStatus('writing');
  };
  const send = async () => {
    // Kept on the phone until it is sent, so nothing is lost without internet.
    saveJson(FILE, draft);
    setStatus('sending');
    const result = await sendMessage(draft, details);
    if (result === 'sent') saveJson(FILE, null);
    setStatus(result);
  };

  const align = { textAlign: rtl ? 'right' : 'left' } as const;
  const problem = { offline: t.sendOffline, busy: t.sendBusy, failed: t.sendFailed }[status as string];

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={[styles.screen, direction, { paddingTop: Platform.OS === 'ios' ? 16 : insets.top + 8 }]}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>{t.contact}</Text>
        <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={8} style={styles.close}>
          <Text style={styles.closeText}>{t.close}</Text>
        </Pressable>
      </View>
      {status === 'sent' ? (
        <View style={styles.sent}>
          <Message title={t.sentTitle} body={draft.replyTo.trim() ? t.sentReply : t.sentBody}>
            <Button label={t.close} onPress={() => router.back()} />
          </Message>
        </View>
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.form, { paddingBottom: insets.bottom + 24 }]}>
          <View style={styles.topics} accessibilityRole="radiogroup">
            {TOPICS.map((topic) => {
              const checked = draft.topic === topic;
              return (
                <Pressable
                  key={topic}
                  accessibilityRole="radio"
                  accessibilityState={{ checked, disabled: sending }}
                  disabled={sending}
                  onPress={() => edit({ topic })}
                  style={[styles.topic, checked && styles.topicChecked]}>
                  <Text style={[styles.topicText, checked && { color: COLORS.background }]}>{t.topics[TOPICS.indexOf(topic)]}</Text>
                </Pressable>
              );
            })}
          </View>
          <TextInput
            value={draft.message}
            onChangeText={(message) => edit({ message })}
            editable={!sending}
            multiline
            maxLength={MAX_MESSAGE}
            placeholder={t.messageHint}
            accessibilityLabel={t.messageHint}
            placeholderTextColor={COLORS.muted}
            selectionColor={COLORS.gold}
            style={[styles.input, styles.message, align]}
          />
          <TextInput
            value={draft.replyTo}
            onChangeText={(replyTo) => edit({ replyTo })}
            editable={!sending}
            maxLength={MAX_REPLY_TO}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder={t.replyHint}
            accessibilityLabel={t.replyHint}
            placeholderTextColor={COLORS.muted}
            selectionColor={COLORS.gold}
            style={[styles.input, align]}
          />
          <Text style={styles.note}>{t.alsoSent}</Text>
          <Text style={[styles.note, styles.details]}>{details}</Text>
          {problem && <Text accessibilityLiveRegion="polite" style={styles.problem}>{problem}</Text>}
          <Button
            label={sending ? t.sending : problem ? t.tryAgain : t.send}
            disabled={sending || !draft.message.trim()}
            onPress={send}
          />
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  title: { color: COLORS.text, fontSize: 24, fontWeight: '700' },
  close: { minHeight: 48, justifyContent: 'center' },
  closeText: { color: COLORS.gold, fontSize: 16, fontWeight: '600' },
  sent: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  form: { gap: 14, paddingHorizontal: 20, paddingTop: 10 },
  topics: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  topic: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 24, borderWidth: 1, borderColor: COLORS.line },
  topicChecked: { backgroundColor: COLORS.gold, borderColor: COLORS.gold },
  topicText: { color: COLORS.text, fontSize: 15, fontWeight: '600' },
  input: { minHeight: 50, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.line, color: COLORS.text, fontSize: 16 },
  message: { minHeight: 150, maxHeight: 260, textAlignVertical: 'top' },
  note: { color: COLORS.muted, fontSize: 14, lineHeight: 20 },
  details: { direction: 'ltr', marginTop: -8 },
  problem: { color: COLORS.warn, fontSize: 15, lineHeight: 21 },
});
