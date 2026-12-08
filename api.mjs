import { tracks, topics, minCrew, maxCrew } from './public/event.mjs';

export const maxBodyBytes = 16_384;
const limits = { name: 100, email: 254, team: 80, message: 2000 };
const uuid = /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i;
const json = (message, status = 200) =>
  Response.json({ message }, { status, headers: { 'Cache-Control': 'no-store' } });
async function digest(value) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, '0')).join('');
}
export async function submit(request, insert) {
  const kind = new URL(request.url).pathname;
  const crew = kind === '/api/registration';
  if (!crew && kind !== '/api/contact') return json('Unknown form.', 404);
  if (request.method !== 'POST') return json('Use the submission form.', 405);
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json')
    return json('Send JSON form data.', 415);
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin)
    return json('Submit from the event website.', 403);
  if (Number(request.headers.get('content-length')) > maxBodyBytes)
    return json('Submission is too large.', 413);
  let input;
  try {
    const reader = request.body?.getReader();
    if (!reader) return json('The submission is empty.', 400);
    let length = 0,
      raw = '';
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBodyBytes) {
        await reader.cancel();
        return json('Submission is too large.', 413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    input = JSON.parse(raw + decoder.decode());
  } catch {
    return json('Could not read the form data.', 400);
  }
  if (!input || typeof input.requestId !== 'string' || !uuid.test(input.requestId))
    return json('Reload the form and try again.', 400);
  const record = {};
  for (const field of crew ? ['name', 'email', 'team'] : ['name', 'email', 'message']) {
    const value = input[field];
    if (typeof value !== 'string' || !value.trim() || value.trim().length > limits[field])
      return json('Check the ' + field + ' field.', 400);
    record[field] = value.trim();
  }
  record.email = record.email.toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.email)) return json('Enter a valid email address.', 400);
  if (crew) {
    record.size = Number(input.size);
    if (
      !['string', 'number'].includes(typeof input.size) ||
      !Number.isInteger(record.size) ||
      record.size < minCrew ||
      record.size > maxCrew
    )
      return json('Choose a valid crew size.', 400);
    if (typeof input.track !== 'string' || !Object.hasOwn(tracks, input.track))
      return json('Choose a listed challenge.', 400);
    record.track = input.track;
  } else {
    if (!topics.includes(input.topic)) return json('Choose a listed topic.', 400);
    record.topic = input.topic;
  }
  const key = crew ? 'registrations/' + (await digest(record.email)) : 'messages/' + input.requestId;
  const fingerprint = await digest(input.requestId + JSON.stringify(record));
  try {
    const accepted = await insert(key, { ...record, receivedAt: new Date().toISOString() }, fingerprint);
    if (!accepted)
      return json(
        crew
          ? 'A crew registration already exists for this contact. Use Contact to request changes.'
          : 'Please edit your message and resubmit.',
        409,
      );
    return json(
      crew
        ? 'Registration received. Your crew is on the list.'
        : 'Message received by the organizer desk.',
      201,
    );
  } catch {
    return json('The organizer desk could not save your submission. Please try again.', 503);
  }
}
