import 'dotenv/config';
import { createClient } from '@libsql/client';

const url =
  process.env.TURSO_DATABASE_URL ||
  'libsql://teamdeveloper-rifky-vunky.aws-ap-southeast-1.turso.io';
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!authToken) {
  console.error('❌ TURSO_AUTH_TOKEN belum diatur di file .env');
  console.error('   Isi TURSO_AUTH_TOKEN terlebih dahulu lalu jalankan: npm run db:seed');
  process.exit(1);
}

const client = createClient({ url, authToken });

const seedData = [
  {
    nama: 'Rifki Hasanudin',
    role: 'Lead Fullstack Developer',
    bio: 'Merancang arsitektur utama portal, integrasi database Turso, dan memastikan performa aplikasi tetap cepat.',
    foto: null,
    fun_facts: JSON.stringify([
      'Americano tanpa gula adalah bahan bakar utama',
      'Suka refactor kode jam 2 pagi',
      'Anti lupa bikin backup database',
    ]),
    urutan: 1,
  },
  {
    nama: 'Ahmad Yahya',
    role: 'Frontend & UI/UX Engineer',
    bio: 'Mengubah wireframe menjadi antarmuka modern yang responsif dan nyaman diakses dari HP hingga laptop.',
    foto: null,
    fun_facts: JSON.stringify([
      'Detail sampai ke jarak 1px',
      'Koleksi font monospace favorit',
      'Dark mode adalah jalan ninjanya',
    ]),
    urutan: 2,
  },
  {
    nama: 'Erza Muclis',
    role: 'Backend & API Engineer',
    bio: 'Menangani logika server, keamanan endpoint, dan sinkronisasi data layanan agar berjalan mulus.',
    foto: null,
    fun_facts: JSON.stringify([
      'Selalu cek log sebelum panik',
      'Hobi optimasi query SQL',
      'Pecinta kopi tubruk hitam',
    ]),
    urutan: 3,
  },
  {
    nama: 'Muhammad',
    role: 'QA & System Analyst',
    bio: 'Menguji setiap alur pengguna dan memburu bug tersembunyi sebelum fitur dirilis ke publik.',
    foto: null,
    fun_facts: JSON.stringify([
      'Bisa menemukan bug dalam 3 klik',
      'Catatan skenario tes selalu rapi',
      'Teh hijau hangat teman testing',
    ]),
    urutan: 4,
  },
  {
    nama: 'Nur Khotim Rohmatullah',
    role: 'DevOps & Deployment',
    bio: 'Mengelola build pipeline, domain, SSL, dan menjaga server tetap online 24/7 tanpa drama.',
    foto: null,
    fun_facts: JSON.stringify([
      'Terminal selalu terbuka di 3 monitor',
      'Automasi semua hal yang berulang',
      'Tenang menghadapi deploy hari Jumat',
    ]),
    urutan: 5,
  },
];

async function main() {
  console.log(`🔌 Menghubungkan ke Turso: ${url}`);

  await client.execute(`
    CREATE TABLE IF NOT EXISTS developers (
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
    )
  `);

  for (const col of ['ig', 'tiktok', 'wa']) {
    try {
      await client.execute(`ALTER TABLE developers ADD COLUMN ${col} TEXT`);
    } catch {
      // Kolom sudah ada
    }
  }

  await client.execute(`
    CREATE TABLE IF NOT EXISTS page_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL DEFAULT ''
    )
  `);

  const existing = await client.execute('SELECT COUNT(*) as total FROM developers');
  const total = Number(existing.rows[0]?.total ?? 0);

  if (total > 0 && !process.argv.includes('--reset')) {
    console.log(`ℹ️  Tabel developers sudah berisi ${total} data. Gunakan --reset untuk mengisi ulang.`);
    process.exit(0);
  }

  if (process.argv.includes('--reset')) {
    await client.execute('DELETE FROM developers');
    console.log('🗑️  Data lama dihapus (--reset).');
  }

  for (const dev of seedData) {
    await client.execute({
      sql: 'INSERT INTO developers (nama, role, bio, foto, fun_facts, ig, tiktok, wa, urutan) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      args: [
        dev.nama,
        dev.role,
        dev.bio,
        dev.foto,
        dev.fun_facts,
        'https://instagram.com/',
        'https://tiktok.com/',
        'https://wa.me/',
        dev.urutan,
      ],
    });
  }

  console.log(`✅ Berhasil memasukkan ${seedData.length} data developer ke Turso!`);
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Gagal menjalankan seed Turso:', err);
  process.exit(1);
});
