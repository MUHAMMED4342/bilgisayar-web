-- Programlara beğeni / beğenmeme ve yorum kurulumu
-- Supabase SQL Editor'de bir kez çalıştırın. forum-kurulum.sql daha önce çalıştırılmış olmalı
-- (forum_profiller tablosuna ihtiyaç var). Forum hesapları programlarda da geçerlidir.

create table public.program_yorumlari (
  id uuid primary key default gen_random_uuid(),
  program_id text not null check (program_id ~ '^[a-z0-9-]{1,60}$'),
  yazar_id uuid not null default auth.uid() references public.forum_profiller(id) on delete cascade,
  metin text not null check (char_length(metin) between 2 and 1500),
  olusturma timestamptz not null default now()
);
create index program_yorumlari_program on public.program_yorumlari (program_id, olusturma);

create table public.program_oylari (
  program_id text not null check (program_id ~ '^[a-z0-9-]{1,60}$'),
  kullanici_id uuid not null default auth.uid() references public.forum_profiller(id) on delete cascade,
  oy smallint not null check (oy in (1, -1)),
  primary key (program_id, kullanici_id)
);

-- Herkese açık toplamlar (kimin ne oy verdiği görünmez)
create view public.program_ozet as
select x.program_id,
       count(*) filter (where x.oy = 1)  as begeni,
       count(*) filter (where x.oy = -1) as begenmeme,
       count(*) filter (where x.oy = 0)  as yorum
from (
  select program_id, oy::int as oy from public.program_oylari
  union all
  select program_id, 0 from public.program_yorumlari
) x
group by x.program_id;
grant select on public.program_ozet to anon, authenticated;

alter table public.program_yorumlari enable row level security;
alter table public.program_oylari enable row level security;

create policy pyorum_oku on public.program_yorumlari for select using (true);
create policy pyorum_ekle on public.program_yorumlari for insert to authenticated with check (yazar_id = auth.uid());
create policy pyorum_sil on public.program_yorumlari for delete to authenticated using (yazar_id = auth.uid());

create policy poy_oku on public.program_oylari for select to authenticated using (kullanici_id = auth.uid());
create policy poy_ekle on public.program_oylari for insert to authenticated with check (kullanici_id = auth.uid());
create policy poy_guncelle on public.program_oylari for update to authenticated using (kullanici_id = auth.uid()) with check (kullanici_id = auth.uid());
create policy poy_sil on public.program_oylari for delete to authenticated using (kullanici_id = auth.uid());
