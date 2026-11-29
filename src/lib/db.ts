import { createClient, type Client } from '@libsql/client';

export interface Developer {
  id: number;
  nama: string;
  role: string;
  bio: string;
  foto: string | null;
  funFacts: string[];
  ig: string | null;
  tiktok: string | null;
  wa: string | null;
}

export const DEFAULT_DEVELOPERS: Developer[] = [
  {
    id: 1,
    nama: 'Rifki Hasanudin',
    role: 'Lead Fullstack Developer',
    bio: 'Merancang arsitektur utama portal, integrasi database Turso, dan memastikan performa aplikasi tetap cepat.',
    foto: null,
    funFacts: [
      'Americano tanpa gula adalah bahan bakar utama',
      'Suka refactor kode jam 2 pagi',
      'Anti lupa bikin backup database',
    ],
    ig: 'https://instagram.com/',
    tiktok: 'https://tiktok.com/',
    wa: 'https://wa.me/',
  },
  {
    id: 2,
    nama: 'Ahmad Yahya',
    role: 'Frontend & UI/UX Engineer',
    bio: 'Mengubah wireframe menjadi antarmuka modern yang responsif dan nyaman diakses dari HP hingga laptop.',
    foto: null,
    funFacts: [
      'Detail sampai ke jarak 1px',
      'Koleksi font monospace favorit',
      'Dark mode adalah jalan ninjanya',
    ],
    ig: 'https://instagram.com/',
    tiktok: 'https://tiktok.com/',
    wa: 'https://wa.me/',
  },
  {
    id: 3,
    nama: 'Erza Muclis',
    role: 'Backend & API Engineer',
    bio: 'Menangani logika server, keamanan endpoint, dan sinkronisasi data layanan agar berjalan mulus.',
    foto: null,
    funFacts: [
      'Selalu cek log sebelum panik',
      'Hobi optimasi query SQL',
      'Pecinta kopi tubruk hitam',
    ],
    ig: 'https://instagram.com/',
    tiktok: 'https://tiktok.com/',
    wa: 'https://wa.me/',
  },
  {
    id: 4,
    nama: 'Muhammad',
    role: 'QA & System Analyst',
    bio: 'Menguji setiap alur pengguna dan memburu bug tersembunyi sebelum fitur dirilis ke publik.',
    foto: null,
    funFacts: [
      'Bisa menemukan bug dalam 3 klik',
      'Catatan skenario tes selalu rapi',
      'Teh hijau hangat teman testing',
    ],
    ig: 'https://instagram.com/',
    tiktok: 'https://tiktok.com/',
    wa: 'https://wa.me/',
  },
  {
    id: 5,
    nama: 'Nur Khotim Rohmatullah',
    role: 'DevOps & Deployment',
    bio: 'Mengelola build pipeline, domain, SSL, dan menjaga server tetap online 24/7 tanpa drama.',
    foto: null,
    funFacts: [
      'Terminal selalu terbuka di 3 monitor',
      'Automasi semua hal yang berulang',
      'Tenang menghadapi deploy hari Jumat',
    ],
    ig: 'https://instagram.com/',
    tiktok: 'https://tiktok.com/',
    wa: 'https://wa.me/',
  },
];

function getTursoClient(): Client | null {
  const url =
    import.meta.env.TURSO_DATABASE_URL ||
    process.env.TURSO_DATABASE_URL ||
    'libsql://teamdeveloper-rifky-vunky.aws-ap-southeast-1.turso.io';

  const authToken =
    import.meta.env.TURSO_AUTH_TOKEN || process.env.TURSO_AUTH_TOKEN;

  if (!authToken) {
    return null;
  }

  return createClient({
    url,
    authToken,
  });
}

function parseFunFacts(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map(String);
  }
  if (typeof raw !== 'string' || !raw.trim()) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map(String);
    }
  } catch {
    // Fallback jika disimpan sebagai teks dipisah baris/koma
  }
  return raw
    .split(/\r?\n|,/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function getDevelopersList(): Promise<Developer[]> {
  const client = getTursoClient();

  if (!client) {
    console.warn(
      '[Turso] TURSO_AUTH_TOKEN belum diisi di .env — menampilkan data default 5 developer.'
    );
    return DEFAULT_DEVELOPERS;
  }

  try {
    const result = await client.execute(
      'SELECT id, nama, role, bio, foto, fun_facts, ig, tiktok, wa FROM developers ORDER BY urutan ASC, id ASC'
    );

    if (!result.rows || result.rows.length === 0) {
      console.warn(
        '[Turso] Tabel developers masih kosong — menampilkan data default. Jalankan `npm run db:seed`.'
      );
      return DEFAULT_DEVELOPERS;
    }

    return result.rows.map((row) => ({
      id: Number(row.id),
      nama: String(row.nama ?? ''),
      role: String(row.role ?? ''),
      bio: String(row.bio ?? ''),
      foto: row.foto ? String(row.foto) : null,
      funFacts: parseFunFacts(row.fun_facts),
      ig: row.ig ? String(row.ig) : null,
      tiktok: row.tiktok ? String(row.tiktok) : null,
      wa: row.wa ? String(row.wa) : null,
    }));
  } catch (error) {
    console.error('[Turso] Gagal mengambil data developers:', error);
    return DEFAULT_DEVELOPERS;
  }
}
