// Vercel Serverless Function: Syncs tracker state with Cloudflare D1 via D1 HTTP API

const DEFAULT_USER_KEY = 'default';

async function queryD1(sql, params = []) {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const databaseId = process.env.CLOUDFLARE_D1_DATABASE_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;

  if (!accountId || !databaseId || !apiToken) {
    throw new Error('Cloudflare D1 environment variables are not configured');
  }

  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/query`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ sql, params }),
  });

  const result = await response.json();
  if (!response.ok || !result.success) {
    const msg =
      result?.errors?.[0]?.message || `Cloudflare D1 error (${response.status})`;
    throw new Error(msg);
  }

  return result.result?.[0]?.results || [];
}

async function ensureTable() {
  await queryD1(
    `CREATE TABLE IF NOT EXISTS tracker_state (
      user_key TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`
  );
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');

  if (
    !process.env.CLOUDFLARE_ACCOUNT_ID ||
    !process.env.CLOUDFLARE_D1_DATABASE_ID ||
    !process.env.CLOUDFLARE_API_TOKEN
  ) {
    return res.status(503).json({
      configured: false,
      error: 'Cloudflare D1 not configured yet',
    });
  }

  const userKey =
    (req.query && req.query.key) ||
    (req.body && req.body.key) ||
    DEFAULT_USER_KEY;

  try {
    await ensureTable();

    if (req.method === 'GET') {
      const rows = await queryD1(
        'SELECT data, updated_at FROM tracker_state WHERE user_key = ? LIMIT 1',
        [String(userKey)]
      );
      if (!rows.length) {
        return res.status(200).json({ configured: true, data: null });
      }
      return res.status(200).json({
        configured: true,
        data: JSON.parse(rows[0].data),
        updatedAt: rows[0].updated_at,
      });
    }

    if (req.method === 'POST') {
      const body =
        typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      const payload = body && body.data ? body.data : body;
      if (!payload || typeof payload !== 'object') {
        return res.status(400).json({ error: 'Invalid tracker payload' });
      }

      const now = new Date().toISOString();
      await queryD1(
        `INSERT INTO tracker_state (user_key, data, updated_at)
         VALUES (?, ?, ?)
         ON CONFLICT(user_key) DO UPDATE SET
           data = excluded.data,
           updated_at = excluded.updated_at`,
        [String(userKey), JSON.stringify(payload), now]
      );

      return res.status(200).json({ configured: true, ok: true, updatedAt: now });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({
      configured: true,
      error: err.message || 'Internal Server Error',
    });
  }
};
