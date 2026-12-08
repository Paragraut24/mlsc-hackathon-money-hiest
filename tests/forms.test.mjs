import test from 'node:test';
import assert from 'node:assert/strict';
import { submit, maxBodyBytes } from '../api.mjs';
const sample = {
  name: 'Sam',
  email: 'sam@example.org',
  team: 'The Crew',
  size: '3',
  track: 'ai',
  requestId: crypto.randomUUID(),
};
const request = (body, path = 'registration') =>
  new Request('https://event.example/api/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
for (const [field, value] of [
  ['email', 'invalid'],
  ['size', 5],
  ['size', true],
  ['track', 'unknown'],
]) {
  test('reject invalid ' + field + ' ' + value, async () => {
    let writes = 0;
    assert.equal(
      (
        await submit(request({ ...sample, [field]: value }), () => {
          writes++;
        })
      ).status,
      400,
    );
    assert.equal(writes, 0);
  });
}
test('enforce the limit without a Content-Length header', async () => {
  assert.equal(
    (await submit(request({ ...sample, name: 'x'.repeat(maxBodyBytes) }), () => true)).status,
    413,
  );
});
test('retry a saved request, then reject a second crew with the same email', async () => {
  const rows = new Map();
  const insert = (key, record, fingerprint) => {
    if (!rows.has(key)) rows.set(key, fingerprint);
    return rows.get(key) === fingerprint;
  };
  for (let i = 0; i < 2; i++) assert.equal((await submit(request(sample), insert)).status, 201);
  assert.equal(
    (
      await submit(
        request({ ...sample, email: sample.email.toUpperCase(), requestId: crypto.randomUUID() }),
        insert,
      )
    ).status,
    409,
  );
  assert.equal(rows.size, 1);
});
test('report a failed write', async () => {
  assert.equal(
    (
      await submit(request(sample), () => {
        throw Error('offline');
      })
    ).status,
    503,
  );
});
test('route organizer messages to separate records', async () => {
  const input = { ...sample, topic: 'Sponsorship', message: 'We can provide mentors.' };
  assert.equal(
    (
      await submit(request(input, 'contact'), (key, record) => {
        assert.equal(key, 'messages/' + input.requestId);
        assert.equal(record.message, input.message);
        return true;
      })
    ).status,
    201,
  );
});
