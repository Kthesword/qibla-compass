import { newDraft, parseDraft, phoneDetails, sendMessage } from '../contact';

const draft = newDraft({ topic: 'idea', message: 'Add prayer times' });
const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

test('an edited message gets a new id, so the server does not mistake it for the old one', () => {
  const edited = newDraft({ ...draft, message: 'Add widgets' });
  expect(edited).toMatchObject({ topic: 'idea', message: 'Add widgets' });
  expect(edited.id).not.toBe(draft.id);
});

test('reads back a saved draft and ignores a damaged one', () => {
  expect(parseDraft(JSON.stringify(draft))).toEqual(draft);
  expect(parseDraft('{')).toBeNull();
  expect(parseDraft('null')).toBeNull();
  expect(parseDraft(JSON.stringify({ ...draft, topic: 'x' }))).toBeNull();
  expect(parseDraft(JSON.stringify({ ...draft, message: 1 }))).toBeNull();
});

test('tells a sent message from no internet, too many, and a server fault', async () => {
  const request = jest.fn();
  globalThis.fetch = request;
  request.mockResolvedValueOnce({ ok: true, status: 200 });
  expect(await sendMessage(draft, 'App 1')).toBe('sent');
  expect(JSON.parse(request.mock.calls[0][1].body)).toEqual({ ...draft, details: 'App 1' });
  request.mockResolvedValueOnce({ ok: false, status: 429 });
  expect(await sendMessage(draft, '')).toBe('busy');
  request.mockResolvedValueOnce({ ok: false, status: 500 });
  expect(await sendMessage(draft, '')).toBe('failed');
  request.mockRejectedValueOnce(new Error('Network request failed'));
  expect(await sendMessage(draft, '')).toBe('offline');
});

test('phone details name the compass state and fit the server limit', () => {
  expect(phoneDetails('noSensor')).toContain('compass: noSensor');
  expect(phoneDetails('x'.repeat(500)).length).toBe(300);
});
