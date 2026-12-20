import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Jika .env belum diisi, client dibiarkan null supaya UI tetap bisa dikerjakan.
// Insert ke Supabase dilewati (lihat submit di pages/Home.jsx).
// Hanya anon key yang boleh dipakai di frontend. Akses dibatasi oleh RLS (lihat supabase/schema.sql).
export const supabase = url && anonKey ? createClient(url, anonKey) : null;

if (!supabase) {
    console.warn('Supabase belum dikonfigurasi: VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY kosong. Insert dilewati.');
}
