-- Programlar, duyuru ve Admin rozeti
-- Supabase SQL Editor'de bir kez çalıştırın (yonetim-kurulum.sql daha önce çalıştırılmış olmalı).

create table if not exists public.programlar (
  id text primary key check (id ~ '^[a-z0-9-]{1,60}$'),
  kat text not null default 'program' check (kat in ('program','eklenti')),
  ad text not null check (char_length(ad) between 2 and 120),
  tur text not null default '',
  kisa text not null check (char_length(kisa) between 5 and 300),
  aciklama text not null default '' check (char_length(aciklama) <= 10000),
  ek text not null default '',
  indir text not null check (indir ~ '^https://'),
  etiket text not null default 'Programı indir',
  kaynak text not null default '' check (kaynak = '' or kaynak ~ '^https://'),
  sira int not null default 1000,
  olusturma timestamptz not null default now()
);

create table if not exists public.site_ayarlari (
  anahtar text primary key,
  deger text not null default ''
);

alter table public.programlar enable row level security;
alter table public.site_ayarlari enable row level security;
grant select on public.programlar, public.site_ayarlari to anon, authenticated;
grant insert, update, delete on public.programlar, public.site_ayarlari to authenticated;

drop policy if exists program_oku on public.programlar;
create policy program_oku on public.programlar for select using (true);
drop policy if exists program_admin on public.programlar;
create policy program_admin on public.programlar for all to authenticated using (public.yonetici_mi()) with check (public.yonetici_mi());
drop policy if exists ayar_oku on public.site_ayarlari;
create policy ayar_oku on public.site_ayarlari for select using (true);
drop policy if exists ayar_admin on public.site_ayarlari;
create policy ayar_admin on public.site_ayarlari for all to authenticated using (public.yonetici_mi()) with check (public.yonetici_mi());

-- Rozet için yöneticilerin yalnızca kimlik numaraları okunabilir.
create or replace function public.yonetici_idleri() returns setof uuid
language sql stable security definer set search_path = public as $$
  select id from public.forum_yoneticiler;
$$;
grant execute on function public.yonetici_idleri() to anon, authenticated;

-- Mevcut programlar ve duyuru
insert into public.programlar (id, kat, ad, tur, kisa, ek, indir, etiket, kaynak, sira) values
  ('kara-borsa', 'program', 'Kara Borsa Oyunu', 'v6.2', 'Karanlık maddeler alıp satarak zenginleşmeye çalıştığın bir ticaret simülasyonu.', '', 'https://github.com/MUHAMMED4342/kara_borsa_oyun/releases/latest/download/KaraborsaSimulasyonu.exe', 'Programı indir (.exe)', 'https://github.com/MUHAMMED4342/kara_borsa_oyun', 10),
  ('youtube-indirici-pro', 'program', 'Youtube İndirici Pro', 'v2.0', 'YouTube ve diğer video sitelerinden video indirir. Reklamsız, deneme süresi yok.', '', 'https://github.com/MUHAMMED4342/youtube_indirici_pro/releases/latest/download/youtube_indirici_pro.setup.exe', 'Programı indir (.exe)', 'https://github.com/MUHAMMED4342/youtube_indirici_pro', 20),
  ('python-manager', 'program', 'Python Manager', '', 'Python işlerini terminal yerine arayüzden yönetmeni sağlar.', 'Arayüz şimdilik yalnızca İngilizce.', 'https://github.com/MUHAMMED4342/PythonManager/releases/latest/download/PythonManager.zip', 'Programı indir (.zip)', 'https://github.com/MUHAMMED4342/PythonManager', 30),
  ('gameroom-ceviri', 'program', 'QuentinC''s Gameroom Türkçe Çeviri Dosyası', '', 'QuentinC''s Gameroom için NVDA Türkçe sözlüğünü otomatik etkinleştirir.', 'Sözlük dosyasını yazan: Kahraman Ören Tepe. Çeviri şu anda Muhammed Ali tarafından sürdürülüyor.', 'https://github.com/MUHAMMED4342/NVDAplayroom-cevirisi/releases/download/v1.0/playroom_cevirici.exe', 'Programı indir (.exe)', 'https://github.com/MUHAMMED4342/NVDAplayroom-cevirisi', 40),
  ('hizli-ceviri', 'eklenti', 'Hızlı Metin Çevirici', '', 'NVDA + 0 tuşlarıyla yazı alanındaki metni çevirip aynı alana yazar.', '', 'https://github.com/MUHAMMED4342/NVDA_eklentileri/raw/refs/heads/main/hizli_ceviri.nvda-addon', 'Eklentiyi indir (.nvda-addon)', 'https://github.com/MUHAMMED4342/NVDA_eklentileri', 50),
  ('konusma-gecmisi', 'eklenti', 'Konuşma Geçmişi', '', 'NVDA''nın okuduğu son konuşmaları kaydeder; kısayolla geri dönüp dinleyebilir ya da kopyalayabilirsin.', '', 'https://github.com/MUHAMMED4342/NVDA_eklentileri/raw/refs/heads/main/konusma_gecmisi.nvda-addon', 'Eklentiyi indir (.nvda-addon)', 'https://github.com/MUHAMMED4342/NVDA_eklentileri', 60)
on conflict (id) do nothing;

insert into public.site_ayarlari (anahtar, deger) values ('duyuru', 'Merhaba, siteme hoş geldin!

Yeni bir Oyun Forumu açıldı. Hesap açıp ücretsiz ve virüssüz oyunlar paylaşabilir, başkalarının paylaştıklarını indirip beğenebilir ve yorumlayabilirsin.

Bültene abone olursan yeni programlardan ve forumdaki yeni oyunlardan haberdar olursun.')
on conflict (anahtar) do nothing;
