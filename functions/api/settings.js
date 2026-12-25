import { json, requireAdmin, turso, ensureTables } from './_lib.js';

// Kunci teks halaman yang boleh diedit dari admin.
// Nilai default-nya ada di markup tim-developer.astro; di sini hanya daftar kuncinya.
export const SETTING_KEYS = [
  'hero_pill',
  'hero_title',
  'hero_subtitle',
  'hero_desc',
  'makers_eyebrow',
  'makers_heading',
  'makers_sub',
  'facts_eyebrow',
  'facts_heading',
  'fact1_icon', 'fact1_value', 'fact1_label',
  'fact2_icon', 'fact2_value', 'fact2_label',
  'fact3_icon', 'fact3_value', 'fact3_label',
  'fact4_icon', 'fact4_value', 'fact4_label',
  'thanks_emoji',
  'thanks_heading',
  'thanks_desc',
  'cheat_hint',
];

// GET /api/settings — publik, dipakai halaman utama.
export async function onRequestGet({ env }) {
  try {
    await ensureTables(env);
    const { rows } = await turso(env, 'SELECT key, value FROM page_settings');
    const settings = {};
    for (const row of rows) settings[row.key] = row.value;
    return json({ settings });
  } catch (err) {
    return json({ error: String(err.message || err) }, 500);
  }
}

// PUT /api/settings — simpan teks halaman (admin).
// Body: { settings: { hero_title: "...", ... } }
export async function onRequestPut({ request, env }) {
  const denied = requireAdmin(request, env);
  if (denied) return denied;
  try {
    const body = await request.json();
    const incoming = body.settings || {};
    await ensureTables(env);
    let saved = 0;
    for (const key of SETTING_KEYS) {
      if (!(key in incoming)) continue;
      const value = String(incoming[key] ?? '');
      await turso(
        env,
        `INSERT INTO page_settings (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
        [key, value]
      );
      saved++;
    }
    return json({ ok: true, saved });
  } catch (err) {
    return json({ error: String(err.message || err) }, 500);
  }
}
