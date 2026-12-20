# Buzzer (React + Vite + Supabase)

Migrasi dari Laravel 12 + Inertia. Tampilan dipertahankan dari versi sebelumnya.

## Setup

1. Buat project Supabase, lalu jalankan `supabase/schema.sql` di SQL Editor. Jika tabel sudah terlanjur dibuat tanpa kolom `content`, jalankan `alter table public.sources add column if not exists content text;`.
2. Salin `.env.example` menjadi `.env` dan isi:
   - `VITE_SUPABASE_URL` dari Project Settings → API
   - `VITE_SUPABASE_ANON_KEY` (anon public key, bukan service role)
3. Install dan jalankan:

```bash
npm install
npm run dev        # http://127.0.0.1:5180
npm run build      # build produksi
npm run preview
```

Catatan: aplikasi menolak jalan tanpa kedua variabel `VITE_SUPABASE_*` (error dilempar di `src/lib/supabase.js`).

## Deploy

Karena memakai React Router (BrowserRouter), host harus mengarahkan semua path ke `index.html`
(contoh: `_redirects` di Netlify `/* /index.html 200`, atau `rewrites` di Vercel).

## Belum diimplementasikan (TODO)

- Ekstraksi metadata dan analisis pola (lihat `src/pages/Home.jsx`).
- Mode komentar disimpan ke `sources` (`input_type: 'comment'`) seperti versi Laravel. Analisis komentar masih simulasi di sisi klien.
