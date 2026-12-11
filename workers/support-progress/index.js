// MileCheck support goal progress. Counts completed, paid Stripe Checkout sessions from the
// reader-support payment links since the goal started, and returns
//   { supporters, amount_cents, updated }
// for assets/support-card.js. Read-only: it uses a Stripe restricted key that can only read
// Checkout Sessions. The key is a Worker secret (STRIPE_KEY), never in this repo.
//
// Env:
//   STRIPE_KEY      secret, restricted key rk_live_... with "Checkout Sessions: Read" only
//   PAYMENT_LINKS   comma-separated plink_... ids of the five support links ($1, $3, $5, $10, other)
//   GOAL_START      ISO date the goal started, e.g. 2026-12-11T00:00:00-08:00
//   ALLOW_ORIGIN    https://milecheckapp.com

const CACHE_SECONDS = 600; // 10 minutes, so Stripe sees at most a handful of calls an hour

export default {
  async fetch(request, env, ctx) {
    const origin = env.ALLOW_ORIGIN || 'https://milecheckapp.com';
    const headers = {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': origin,
      'Cache-Control': `public, max-age=${CACHE_SECONDS}`,
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: { ...headers, 'Access-Control-Allow-Methods': 'GET' } });
    if (request.method !== 'GET') return new Response('{"error":"method"}', { status: 405, headers });

    const cache = caches.default;
    const key = new Request(new URL('/support/progress', request.url).toString());
    const hit = await cache.match(key);
    if (hit) return hit;

    try {
      const body = JSON.stringify(await count(env));
      const res = new Response(body, { headers });
      ctx.waitUntil(cache.put(key, res.clone()));
      return res;
    } catch (e) {
      // The site treats any error as "no count yet" and shows only the goal.
      return new Response('{"error":"unavailable"}', { status: 502, headers: { ...headers, 'Cache-Control': 'no-store' } });
    }
  },
};

async function count(env) {
  const links = String(env.PAYMENT_LINKS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const since = Math.floor(Date.parse(env.GOAL_START) / 1000);
  if (!links.length || !since) throw new Error('config');
  let supporters = 0, cents = 0;
  for (const link of links) {
    let after = '';
    for (let page = 0; page < 20; page++) {
      const q = new URLSearchParams({ payment_link: link, status: 'complete', 'created[gte]': String(since), limit: '100' });
      if (after) q.set('starting_after', after);
      const r = await fetch('https://api.stripe.com/v1/checkout/sessions?' + q, {
        headers: { Authorization: 'Bearer ' + env.STRIPE_KEY },
      });
      if (!r.ok) throw new Error('stripe ' + r.status);
      const j = await r.json();
      for (const s of j.data) {
        if (s.payment_status !== 'paid') continue;
        supporters++;
        cents += s.amount_total || 0;
      }
      if (!j.has_more || !j.data.length) break;
      after = j.data[j.data.length - 1].id;
    }
  }
  return { supporters, amount_cents: cents, updated: new Date().toISOString() };
}
