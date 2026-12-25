# easteregg

## Halaman Admin

Buka `/admin` untuk mengedit komponen halaman tanpa mengubah kode:

- Kartu developer: tambah, edit, hapus (nama, role, bio, foto, fun facts, IG/TikTok/WA, urutan)
- Galeri Kegiatan: upload foto hasil kegiatan (bisa banyak sekaligus, otomatis dikecilkan), edit judul/deskripsi/urutan, hapus. Di halaman utama tampil sebagai kotak marquee 4 baris x 6 foto (baris 1 & 3 jalan ke kiri, baris 2 & 4 ke kanan), tombol "Lihat Semua Galeri" membuka halaman `/galeri`. Saat galeri masih kosong, 19 foto sample dari SI Cakep terisi otomatis sekali (bisa diedit/dihapus dari admin).
- Teks hero, judul section Tim, Galeri Kegiatan, fakta "By The Numbers", dan section penutup

Perubahan tersimpan ke database Turso lewat Cloudflare Pages Functions
(`functions/api/`) dan langsung tampil di halaman utama tanpa deploy ulang.

### Environment variables (Cloudflare Pages)

Atur di **Settings → Environment variables** (Production & Preview):

| Nama | Keterangan |
| --- | --- |
| `TURSO_DATABASE_URL` | URL database Turso (`libsql://...`) |
| `TURSO_AUTH_TOKEN` | Token akses Turso |
| `ADMIN_PASSWORD` | Password untuk masuk halaman `/admin` |

Tanpa `ADMIN_PASSWORD`, API admin menolak semua permintaan tulis.

### Catatan

- Tabel `developers`, `page_settings`, dan `gallery` dibuat otomatis oleh API saat pertama kali diakses.
- Seed awal data developer: `npm run db:seed` (butuh `.env` berisi `TURSO_AUTH_TOKEN`).
- Jika API tidak tersedia (mis. `astro dev` lokal tanpa Functions), halaman utama
  tetap menampilkan data bawaan dari `src/lib/db.ts`. Untuk mencoba API secara lokal,
  gunakan `npx wrangler pages dev dist` setelah `npm run build`.
