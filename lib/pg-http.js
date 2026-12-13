// A Postgres client in about a hundred lines, over the HTTP endpoint a hosted
// Postgres (Neon) exposes, so the app stays dependency-free.
//
// The wire format is the one Neon's own serverless driver uses: POST a JSON
// body { query, params } (or { queries: [...] } for a batch) to
// https://api.<host minus its first label>/sql, with the connection string in
// the Neon-Connection-String header. Rows come back as arrays in field order
// because we ask for array mode, and as text because we ask for raw output.
//
// The endpoint can be overridden with PG_HTTP_ENDPOINT, which is what the test
// suite points at its own little stand-in.

const DEFAULT_TIMEOUT_MS = 15000;

export function httpEndpointFor(connectionString) {
  const url = new URL(connectionString);
  // ep-something-pooler.region.aws.neon.tech -> api.region.aws.neon.tech
  const host = url.hostname.replace(/^[^.]+\./, 'api.');
  return `https://${host}/sql`;
}

export function createPgHttp(connectionString, options = {}) {
  if (!connectionString) throw new Error('no connection string');
  const endpoint = options.endpoint || process.env.PG_HTTP_ENDPOINT || httpEndpointFor(connectionString);
  const timeoutMs = options.timeoutMs || DEFAULT_TIMEOUT_MS;

  async function post(payload) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'Neon-Connection-String': connectionString,
          'Neon-Raw-Text-Output': 'true',
          'Neon-Array-Mode': 'true',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        const err = new Error(`database said ${res.status}: ${String(text).slice(0, 300)}`);
        err.status = res.status;
        throw err;
      }
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  // One statement. Returns { fields, rows, rowCount } with rows as arrays.
  async function query(text, params = []) {
    const out = await post({ query: text, params });
    if (!out || !Array.isArray(out.fields) || !Array.isArray(out.rows)) {
      throw new Error('unexpected answer from the database');
    }
    return out;
  }

  // Several statements in one request, one transaction. Each gets the same
  // answer shape as query().
  async function batch(statements) {
    if (!statements.length) return [];
    const out = await post({ queries: statements.map((s) => ({ query: s.query, params: s.params || [] })) });
    if (!out || !Array.isArray(out.results)) throw new Error('unexpected answer from the database');
    return out.results;
  }

  return { endpoint, query, batch };
}
