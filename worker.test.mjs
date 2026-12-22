import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.mjs';

test('Formularz kontaktowy bez połączenia z Resend', async t => {
  const env = { BRVSK_RESEND_KEY: { get: async () => 'test' }, CONTACT_LIMIT: { limit: async () => ({ success: true }) } };
  const submit = (body = {}, origin = 'https://brvsk.pl') => {
    const data = JSON.stringify({ email: 'test+pl@example.com', message: 'Zażółć & 123', privacy: true, ...body });
    return worker.fetch(new Request('https://brvsk.pl/api/contact', {
      method: 'POST', body: data, headers: {
        Origin: origin, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data)
      }
    }), env);
  };
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json({ id: 'mock' }));
  assert.equal((await submit({ email: 'invalid' })).status, 422);
  assert.equal((await submit({ message: '  ' })).status, 422);
  assert.equal((await submit({ message: 'a'.repeat(5001) })).status, 422);
  assert.equal((await submit({ website: 'bot' })).status, 400);
  assert.equal((await submit({}, 'https://example.com')).status, 403);
  for (const privacy of [false, undefined, 'true', 1]) {
    assert.equal((await submit({ privacy })).status, 422);
  }
  assert.equal(mock.mock.callCount(), 0);
  assert.equal((await submit({ to: 'other@example.com' })).status, 200);
  const [url, options] = mock.mock.calls[0].arguments;
  assert.equal(url, 'https://api.resend.com/emails');
  assert.equal(options.headers.Authorization, 'Bearer test');
  const mail = JSON.parse(options.body);
  assert.equal(mail.reply_to, 'test+pl@example.com');
  assert.deepEqual(mail.to, ['kbarwinski00@gmail.com']);
  assert.ok(mail.text.includes('Zażółć & 123'));
  mock.mock.mockImplementation(async () => Response.json({}, {status:403}));
  assert.equal((await submit()).status, 502);
  env.CONTACT_LIMIT.limit = async () => ({success:false});
  assert.equal((await submit()).status, 429);
  env.BRVSK_RESEND_KEY.get = async () => { throw new Error('unavailable'); };
  assert.equal((await submit()).status, 503);
  delete env.BRVSK_RESEND_KEY;
  assert.equal((await submit()).status, 503);
  assert.equal(mock.mock.callCount(), 2);
});

test('Stałe przekierowanie na HTTPS bez www zachowuje ścieżkę i parametry', async () => {
  for (const origin of ['http://www.brvsk.pl', 'https://www.brvsk.pl', 'http://brvsk.pl']) {
    for (const path of ['/', '/kontakt/?a=1&b=%2F', '//example.org/x']) {
      const result = await worker.fetch(new Request(origin + path), {});
      assert.equal(result.status, 308);
      assert.equal(result.headers.get('Location'), 'https://brvsk.pl' + path);
    }
  }
});

test('Domena główna serwuje pliki bez pętli przekierowań', async () => {
  const request = new Request('https://brvsk.pl/oferta/');
  const response = await worker.fetch(request, { ASSETS: { fetch: r => new Response(r.url) } });
  assert.equal(await response.text(), request.url);
});
