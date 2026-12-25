import { json, requireAdmin, turso, ensureTables } from './_lib.js';

function parseFunFacts(raw) {
  if (Array.isArray(raw)) return raw.map(String);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.map(String);
  } catch {}
  return String(raw)
    .split(/\r?\n|,/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function toDeveloper(row) {
  return {
    id: Number(row.id),
    nama: row.nama ?? '',
    role: row.role ?? '',
    bio: row.bio ?? '',
    foto: row.foto || null,
    funFacts: parseFunFacts(row.fun_facts),
    ig: row.ig || null,
    tiktok: row.tiktok || null,
    wa: row.wa || null,
    urutan: Number(row.urutan ?? 0),
  };
}

function cleanInput(body) {
  const str = (v) => (typeof v === 'string' ? v.trim() : '');
  const nama = str(body.nama);
  const role = str(body.role);
  const bio = str(body.bio);
  if (!nama || !role || !bio) {
    return { error: 'Nama, role, dan bio wajib diisi.' };
  }
  const funFacts = Array.isArray(body.funFacts)
    ? body.funFacts.map((s) => String(s).trim()).filter(Boolean)
    : parseFunFacts(body.funFacts);
  return {
    values: {
      nama,
      role,
      bio,
      foto: str(body.foto) || null,
      fun_facts: JSON.stringify(funFacts),
      ig: str(body.ig) || null,
      tiktok: str(body.tiktok) || null,
      wa: str(body.wa) || null,
      urutan: Number.isFinite(Number(body.urutan)) ? Number(body.urutan) : 0,
    },
  };
}

// Pemulihan satu kali: kartu Rifki Hasanudin terhapus tidak sengaja pada
// 25 Desember 2026, kembalikan data bawaannya (foto profil perlu diupload ulang).
async function restoreRifkiOnce(env) {
  const flag = await turso(
    env,
    "SELECT value FROM page_settings WHERE key = 'rifki_restored_20261225'"
  );
  if (flag.rows.length > 0) return;
  const existing = await turso(
    env,
    "SELECT id FROM developers WHERE nama = 'Rifki Hasanudin'"
  );
  if (existing.rows.length === 0) {
    await turso(
      env,
      `INSERT INTO developers (nama, role, bio, foto, fun_facts, ig, tiktok, wa, urutan)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'Rifki Hasanudin',
        'Lead Fullstack Developer',
        'Merancang arsitektur utama portal, integrasi database Turso, dan memastikan performa aplikasi tetap cepat.',
        null,
        JSON.stringify([
          'Americano tanpa gula adalah bahan bakar utama',
          'Suka refactor kode jam 2 pagi',
          'Anti lupa bikin backup database',
        ]),
        'https://instagram.com/',
        'https://tiktok.com/',
        'https://wa.me/',
        1,
      ]
    );
  }
  await turso(
    env,
    "INSERT INTO page_settings (key, value) VALUES ('rifki_restored_20261225', '1') ON CONFLICT(key) DO UPDATE SET value = '1'"
  );
}

// GET /api/developers — publik, dipakai halaman utama agar data selalu terbaru.
export async function onRequestGet({ env }) {
  try {
    await ensureTables(env);
    await restoreRifkiOnce(env);
    const { rows } = await turso(
      env,
      'SELECT id, nama, role, bio, foto, fun_facts, ig, tiktok, wa, urutan FROM developers ORDER BY urutan ASC, id ASC'
    );
    return json({ developers: rows.map(toDeveloper) });
  } catch (err) {
    return json({ error: String(err.message || err) }, 500);
  }
}

// POST /api/developers — tambah developer (admin).
export async function onRequestPost({ request, env }) {
  const denied = requireAdmin(request, env);
  if (denied) return denied;
  try {
    const body = await request.json();
    const { values, error } = cleanInput(body);
    if (error) return json({ error }, 400);
    await ensureTables(env);
    const result = await turso(
      env,
      'INSERT INTO developers (nama, role, bio, foto, fun_facts, ig, tiktok, wa, urutan) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        values.nama, values.role, values.bio, values.foto, values.fun_facts,
        values.ig, values.tiktok, values.wa, values.urutan,
      ]
    );
    return json({ ok: true, id: Number(result.lastInsertRowid) }, 201);
  } catch (err) {
    return json({ error: String(err.message || err) }, 500);
  }
}

// PUT /api/developers — edit developer, body wajib berisi id (admin).
export async function onRequestPut({ request, env }) {
  const denied = requireAdmin(request, env);
  if (denied) return denied;
  try {
    const body = await request.json();
    const id = Number(body.id);
    if (!id) return json({ error: 'ID developer wajib diisi.' }, 400);
    const { values, error } = cleanInput(body);
    if (error) return json({ error }, 400);
    await ensureTables(env);
    const result = await turso(
      env,
      `UPDATE developers SET nama = ?, role = ?, bio = ?, foto = ?, fun_facts = ?,
       ig = ?, tiktok = ?, wa = ?, urutan = ? WHERE id = ?`,
      [
        values.nama, values.role, values.bio, values.foto, values.fun_facts,
        values.ig, values.tiktok, values.wa, values.urutan, id,
      ]
    );
    if (!result.affectedRowCount) {
      return json({ error: 'Developer tidak ditemukan.' }, 404);
    }
    return json({ ok: true });
  } catch (err) {
    return json({ error: String(err.message || err) }, 500);
  }
}

// DELETE /api/developers?id=123 — hapus developer (admin).
export async function onRequestDelete({ request, env }) {
  const denied = requireAdmin(request, env);
  if (denied) return denied;
  try {
    const id = Number(new URL(request.url).searchParams.get('id'));
    if (!id) return json({ error: 'ID developer wajib diisi.' }, 400);
    await ensureTables(env);
    const result = await turso(env, 'DELETE FROM developers WHERE id = ?', [id]);
    if (!result.affectedRowCount) {
      return json({ error: 'Developer tidak ditemukan.' }, 404);
    }
    return json({ ok: true });
  } catch (err) {
    return json({ error: String(err.message || err) }, 500);
  }
}
