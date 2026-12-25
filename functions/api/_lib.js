// Helper bersama untuk API admin (Cloudflare Pages Functions).
// Database: Turso (libSQL) lewat HTTP pipeline API, tanpa dependency tambahan.

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export function isAdmin(request, env) {
  const expected = env.ADMIN_PASSWORD;
  if (!expected) return false;
  const given = request.headers.get('x-admin-password') || '';
  // Perbandingan sederhana; panjang disamakan dulu agar tidak bocor lewat timing kasar.
  if (given.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < given.length; i++) {
    diff |= given.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}

export function requireAdmin(request, env) {
  if (!env.ADMIN_PASSWORD) {
    return json(
      { error: 'ADMIN_PASSWORD belum diatur di environment Cloudflare Pages.' },
      500
    );
  }
  if (!isAdmin(request, env)) {
    return json({ error: 'Password admin salah.' }, 401);
  }
  return null;
}

function tursoEndpoint(env) {
  const raw =
    env.TURSO_DATABASE_URL ||
    'libsql://teamdeveloper-rifky-vunky.aws-ap-southeast-1.turso.io';
  return raw.replace(/^libsql:\/\//, 'https://').replace(/\/$/, '');
}

// Jalankan satu statement SQL. args: array nilai (string/number/null).
// Mengembalikan { columns, rows } dengan rows sebagai array object.
export async function turso(env, sql, args = []) {
  const token = env.TURSO_AUTH_TOKEN;
  if (!token) {
    throw new Error('TURSO_AUTH_TOKEN belum diatur di environment.');
  }
  const res = await fetch(`${tursoEndpoint(env)}/v2/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      requests: [
        {
          type: 'execute',
          stmt: {
            sql,
            args: args.map((v) =>
              v === null || v === undefined
                ? { type: 'null' }
                : typeof v === 'number'
                  ? { type: 'integer', value: String(Math.trunc(v)) }
                  : { type: 'text', value: String(v) }
            ),
          },
        },
        { type: 'close' },
      ],
    }),
  });
  if (!res.ok) {
    throw new Error(`Turso HTTP ${res.status}: ${await res.text()}`);
  }
  const data = await res.json();
  const result = data.results?.[0];
  if (!result || result.type === 'error') {
    throw new Error(result?.error?.message || 'Query Turso gagal.');
  }
  const cols = (result.response.result.cols || []).map((c) => c.name);
  const rows = (result.response.result.rows || []).map((row) => {
    const obj = {};
    row.forEach((cell, i) => {
      obj[cols[i]] = cell.type === 'null' ? null : cell.value;
    });
    return obj;
  });
  return {
    columns: cols,
    rows,
    lastInsertRowid: result.response.result.last_insert_rowid,
    affectedRowCount: result.response.result.affected_row_count,
  };
}

export async function ensureTables(env) {
  await turso(
    env,
    `CREATE TABLE IF NOT EXISTS developers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nama TEXT NOT NULL,
      role TEXT NOT NULL,
      bio TEXT NOT NULL,
      foto TEXT,
      fun_facts TEXT NOT NULL DEFAULT '[]',
      ig TEXT,
      tiktok TEXT,
      wa TEXT,
      urutan INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`
  );
  await turso(
    env,
    `CREATE TABLE IF NOT EXISTS page_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL DEFAULT ''
    )`
  );
  await turso(
    env,
    `CREATE TABLE IF NOT EXISTS gallery (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      judul TEXT NOT NULL,
      deskripsi TEXT NOT NULL DEFAULT '',
      foto TEXT NOT NULL,
      urutan INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`
  );
}
