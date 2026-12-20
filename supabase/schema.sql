-- Jalankan di Supabase: SQL Editor → New query → Run.

create table if not exists public.sources (
    id uuid primary key default gen_random_uuid(),
    url text not null,
    content text,
    input_type text not null default 'post_url',
    status text not null default 'queued',
    created_at timestamptz not null default now()
);

alter table public.sources enable row level security;

-- content: teks komentar (mode komentar). Nullable seperti migrasi versi Laravel.
-- Anon (pengunjung tanpa login) hanya boleh insert. Belum ada select untuk publik.
create policy "anon can insert sources"
    on public.sources
    for insert
    to anon
    with check (true);
