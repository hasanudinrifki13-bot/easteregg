import { json, requireAdmin, turso, ensureTables } from './_lib.js';
import { GALLERY_SEED } from './gallery-seed.js';

// Galeri hasil kegiatan tim. Foto disimpan sebagai data URL JPEG hasil
// resize di browser admin (atau URL https), sama seperti foto profil developer.

const MAX_FOTO_LENGTH = 2_500_000; // ~1.8 MB gambar setelah base64

function toItem(row) {
  return {
    id: Number(row.id),
    judul: row.judul ?? '',
    deskripsi: row.deskripsi ?? '',
    foto: row.foto || null,
    urutan: Number(row.urutan ?? 0),
    createdAt: row.created_at ?? null,
  };
}

function cleanInput(body) {
  const str = (v) => (typeof v === 'string' ? v.trim() : '');
  const judul = str(body.judul);
  const foto = str(body.foto);
  if (!judul) return { error: 'Judul kegiatan wajib diisi.' };
  if (!foto) return { error: 'Foto wajib diupload.' };
  if (foto.length > MAX_FOTO_LENGTH) {
    return { error: 'Foto terlalu besar. Upload ulang, foto akan dikecilkan otomatis.' };
  }
  if (!foto.startsWith('data:image/') && !foto.startsWith('https://')) {
    return { error: 'Format foto tidak valid.' };
  }
  return {
    values: {
      judul,
      deskripsi: str(body.deskripsi),
      foto,
      urutan: Number.isFinite(Number(body.urutan)) ? Number(body.urutan) : 0,
    },
  };
}

// GET /api/gallery — publik, dipakai section Galeri Kegiatan di halaman utama.
async function seedIfEmpty(env) {
  const { rows } = await turso(env, 'SELECT COUNT(*) AS n FROM gallery');
  if (Number(rows[0]?.n || 0) > 0) return;
  const flag = await turso(env, "SELECT value FROM page_settings WHERE key = 'gallery_seeded'");
  if (flag.rows.length > 0) return; // sudah pernah di-seed, jangan isi ulang
  for (const item of GALLERY_SEED) {
    await turso(
      env,
      'INSERT INTO gallery (judul, deskripsi, foto, urutan) VALUES (?, ?, ?, ?)',
      [item.judul, item.deskripsi, item.foto, item.urutan]
    );
  }
  await turso(
    env,
    "INSERT INTO page_settings (key, value) VALUES ('gallery_seeded', '1') ON CONFLICT(key) DO UPDATE SET value = '1'"
  );
}

export async function onRequestGet({ env }) {
  try {
    await ensureTables(env);
    await seedIfEmpty(env);
    const { rows } = await turso(
      env,
      'SELECT id, judul, deskripsi, foto, urutan, created_at FROM gallery ORDER BY urutan ASC, id DESC'
    );
    return json({ items: rows.map(toItem) });
  } catch (err) {
    return json({ error: String(err.message || err) }, 500);
  }
}

// POST /api/gallery — tambah foto kegiatan (admin).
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
      'INSERT INTO gallery (judul, deskripsi, foto, urutan) VALUES (?, ?, ?, ?)',
      [values.judul, values.deskripsi, values.foto, values.urutan]
    );
    return json({ ok: true, id: Number(result.lastInsertRowid) }, 201);
  } catch (err) {
    return json({ error: String(err.message || err) }, 500);
  }
}

// PUT /api/gallery — edit foto kegiatan, body wajib berisi id (admin).
export async function onRequestPut({ request, env }) {
  const denied = requireAdmin(request, env);
  if (denied) return denied;
  try {
    const body = await request.json();
    const id = Number(body.id);
    if (!id) return json({ error: 'ID galeri wajib diisi.' }, 400);
    const { values, error } = cleanInput(body);
    if (error) return json({ error }, 400);
    await ensureTables(env);
    const result = await turso(
      env,
      'UPDATE gallery SET judul = ?, deskripsi = ?, foto = ?, urutan = ? WHERE id = ?',
      [values.judul, values.deskripsi, values.foto, values.urutan, id]
    );
    if (!result.affectedRowCount) {
      return json({ error: 'Foto galeri tidak ditemukan.' }, 404);
    }
    return json({ ok: true });
  } catch (err) {
    return json({ error: String(err.message || err) }, 500);
  }
}

// DELETE /api/gallery?id=123 — hapus foto kegiatan (admin).
export async function onRequestDelete({ request, env }) {
  const denied = requireAdmin(request, env);
  if (denied) return denied;
  try {
    const id = Number(new URL(request.url).searchParams.get('id'));
    if (!id) return json({ error: 'ID galeri wajib diisi.' }, 400);
    await ensureTables(env);
    const result = await turso(env, 'DELETE FROM gallery WHERE id = ?', [id]);
    if (!result.affectedRowCount) {
      return json({ error: 'Foto galeri tidak ditemukan.' }, 404);
    }
    return json({ ok: true });
  } catch (err) {
    return json({ error: String(err.message || err) }, 500);
  }
}
