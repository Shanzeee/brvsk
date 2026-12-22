const result = (status, error) => Response.json(error ? { error } : { ok: true }, {
  status, headers: { 'Cache-Control': 'no-store' }
});

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === 'www.brvsk.pl' || (url.hostname === 'brvsk.pl' && url.protocol === 'http:')) {
      return Response.redirect('https://brvsk.pl' + url.pathname + url.search, 308);
    }
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (url.pathname !== '/api/contact') return result(404, 'not_found');
    if (request.method !== 'POST') return result(405, 'method');
    if (request.headers.get('Origin') !== url.origin) return result(403, 'origin');
    if (!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type') || '')) {
      return result(415, 'content_type');
    }
    const length = request.headers.get('Content-Length');
    if (!length || Number(length) > 32768) return result(413, 'size');
    let body;
    try {
      body = await request.json();
    } catch {
      return result(400, 'json');
    }
    if (!body || body.website || typeof body.message !== 'string' || typeof body.email !== 'string') {
      return result(400, 'invalid');
    }
    const message = body.message.trim();
    const email = body.email.trim();
    if (!message || message.length > 5000) return result(422, 'message');
    if (email.length > 254 || !/^[a-z0-9._%+'-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email)) {
      return result(422, 'email');
    }
    if (body.privacy !== true) return result(422, 'privacy');
    let apiKey;
    try {
      apiKey = await env.BRVSK_RESEND_KEY?.get();
    } catch {
      return result(503, 'unavailable');
    }
    if (!apiKey) return result(503, 'unavailable');
    try {
      const key = request.headers.get('CF-Connecting-IP') || 'local';
      const { success } = await env.CONTACT_LIMIT.limit({ key });
      if (!success) return result(429, 'limit');
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        signal: AbortSignal.timeout(10000),
        headers: {
          Authorization: 'Bearer ' + apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: 'BRVSK <formularz@brvsk.pl>',
          to: ['kbarwinski00@gmail.com'],
          reply_to: email,
          subject: 'Nowe zapytanie z brvsk.pl',
          text: 'E-mail do odpowiedzi: ' + email + '\n\n' + message
        })
      });
      if (!response.ok || !(await response.json()).id) return result(502, 'delivery');
      return result(200);
    } catch {
      return result(502, 'delivery');
    }
  }
};
