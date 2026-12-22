import Constants from 'expo-constants';
import { Platform } from 'react-native';

const SERVER = 'https://qibla-contact.kthesword.workers.dev/messages';
const TIMEOUT = 30_000;

export const TOPICS = ['problem', 'idea', 'question'] as const;
export type Topic = (typeof TOPICS)[number];
export const MAX_MESSAGE = 2000;
export const MAX_REPLY_TO = 200;

/** `id` lets the server ignore a message it already has, when only its answer got lost. */
export type Draft = { id: string; topic: Topic; message: string; replyTo: string };

export function newDraft(changes?: Partial<Draft>): Draft {
  const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  return { topic: 'problem', message: '', replyTo: '', ...changes, id };
}

export function parseDraft(text: string): Draft | null {
  try {
    const { id, topic, message, replyTo } = JSON.parse(text);
    const valid = [id, message, replyTo].every((value) => typeof value === 'string') && TOPICS.includes(topic);
    return valid ? { id, topic, message, replyTo } : null;
  } catch {
    return null;
  }
}

/** What helps to solve a compass problem. Never includes the location. */
export function phoneDetails(compass: string): string {
  const phone =
    Platform.OS === 'android'
      ? `Android ${Platform.constants.Release} · ${Platform.constants.Brand} ${Platform.constants.Model}`
      : `iOS ${Platform.Version}`;
  return `App ${Constants.expoConfig?.version ?? '?'} · ${phone} · compass: ${compass}`.slice(0, 300);
}

export type SendResult = 'sent' | 'offline' | 'busy' | 'failed';

export async function sendMessage(draft: Draft, details: string): Promise<SendResult> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT);
  try {
    const response = await fetch(SERVER, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...draft, details }),
      signal: abort.signal,
    });
    if (response.ok) return 'sent';
    return response.status === 429 ? 'busy' : 'failed';
  } catch {
    return 'offline';
  } finally {
    clearTimeout(timer);
  }
}
