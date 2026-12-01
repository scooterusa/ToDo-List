// Cloudflare Worker: tiny sync backend for the to-do app.
// The user's access key (sent as "Authorization: Bearer <key>") is also the name the
// data is stored under, so nobody can read a list without knowing its key.
// Binding:  KV namespace "TODO".
// Optional secret ALLOWED_KEYS = comma-separated keys; if set, only those keys may be used
// (stops strangers from storing data in your KV).
const KEY_RE = /^[A-Za-z0-9]{20,35}$/;
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, If-Match',
  'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
};
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {status, headers: {...cors, 'Content-Type': 'application/json'}});

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, {headers: cors});
    if (new URL(req.url).pathname !== '/list') return json({error: 'not found'}, 404);

    const key = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
    const allowed = env.ALLOWED_KEYS ? env.ALLOWED_KEYS.split(',').map(k => k.trim()) : null;
    if (!KEY_RE.test(key) || (allowed && !allowed.includes(key))) return json({error: 'unauthorized'}, 401);

    const slot = `doc:${key}`;
    const stored = (await env.TODO.get(slot, 'json')) ?? {rev: 0, doc: null};
    if (req.method === 'GET') return json(stored);
    if (req.method === 'PUT') {
      if (Number(req.headers.get('If-Match')) !== stored.rev) return json(stored, 409);
      const {doc} = await req.json();
      if (!doc || !Array.isArray(doc.categories)) return json({error: 'bad body'}, 400);
      const next = {rev: stored.rev + 1, doc};
      await env.TODO.put(slot, JSON.stringify(next));
      return json({rev: next.rev});
    }
    return json({error: 'method not allowed'}, 405);
  },
};
