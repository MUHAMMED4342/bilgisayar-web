-- Oyun Forumu kurulumu
-- Supabase SQL Editor'de yeni/veritabanı kurulumu için bu dosyanın tamamını bir kez çalıştırın.
-- Ayrıca Authentication > Providers > Email bölümünde "Confirm email" seçeneğini KAPATIN.
-- Kullanıcılar e-posta vermediği için doğrulama yapılamaz.

create table public.forum_profiller (
  id uuid primary key references auth.users(id) on delete cascade,
  kullanici_adi text not null check (kullanici_adi ~ '^[A-Za-z0-9_]{3,20}$'),
  olusturma timestamptz not null default now()
);
create unique index forum_profiller_ad on public.forum_profiller (lower(kullanici_adi));

-- Kayıt olunca profil otomatik oluşur
create function public.forum_yeni_kullanici() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.forum_profiller (id, kullanici_adi)
  values (new.id, new.raw_user_meta_data->>'kullanici_adi');
  return new;
end $$;
create trigger forum_yeni_kullanici after insert on auth.users
  for each row execute function public.forum_yeni_kullanici();

create table public.forum_oyunlar (
  id uuid primary key default gen_random_uuid(),
  yazar_id uuid not null default auth.uid() references public.forum_profiller(id) on delete cascade,
  baslik text not null check (char_length(baslik) between 3 and 100),
  kategori text not null check (kategori in (
    'Aksiyon',
    'Macera',
    'Korku ve Gerilim',
    'Bulmaca',
    'Strateji',
    'Rol Yapma (RPG)',
    'Yarış',
    'Simülasyon',
    'Spor',
    'Dövüş',
    'Nişancı (FPS ve TPS)',
    'Hayatta Kalma',
    'Açık Dünya',
    'Platform',
    'Kelime ve Bilgi',
    'Masa ve Kart Oyunları',
    'Zeka ve Mantık',
    'Eğitici Oyunlar',
    'Çevrim İçi ve Çok Oyunculu',
    'Tek Oyunculu',
    'Sesli Oyunlar',
    'Bağımsız Oyunlar (Indie)',
    'Retro ve Klasik Oyunlar',
    'Diğer'
  )),
  aciklama text not null check (char_length(aciklama) between 20 and 3000),
  indirme_linki text not null check (indirme_linki ~ '^https://[^\\s]+$' and char_length(indirme_linki) between 12 and 500),
  virustotal_linki text check (virustotal_linki is null or (virustotal_linki ~ '^https://www\\.virustotal\\.com/[^\\s]+$' and char_length(virustotal_linki) <= 450)),
  ucretsiz_onay boolean not null check (ucretsiz_onay),
  temiz_onay boolean not null check (temiz_onay),
  gizli boolean not null default false,
  olusturma timestamptz not null default now()
);

create table public.forum_yorumlar (
  id uuid primary key default gen_random_uuid(),
  oyun_id uuid not null references public.forum_oyunlar(id) on delete cascade,
  yazar_id uuid not null default auth.uid() references public.forum_profiller(id) on delete cascade,
  metin text not null check (char_length(metin) between 2 and 1500),
  olusturma timestamptz not null default now()
);

create table public.forum_begeniler (
  oyun_id uuid not null references public.forum_oyunlar(id) on delete cascade,
  kullanici_id uuid not null default auth.uid() references public.forum_profiller(id) on delete cascade,
  primary key (oyun_id, kullanici_id)
);

create table public.forum_bildirimler (
  oyun_id uuid not null references public.forum_oyunlar(id) on delete cascade,
  kullanici_id uuid not null default auth.uid() references public.forum_profiller(id) on delete cascade,
  neden text not null check (char_length(neden) <= 100),
  olusturma timestamptz not null default now(),
  primary key (oyun_id, kullanici_id)
);

-- 3 farklı üye bildirirse oyun otomatik gizlenir (yönetici Supabase panelinden inceler)
create function public.forum_bildirim_say() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.forum_bildirimler where oyun_id = new.oyun_id) >= 3 then
    update public.forum_oyunlar set gizli = true where id = new.oyun_id;
  end if;
  return new;
end $$;
create trigger forum_bildirim_say after insert on public.forum_bildirimler
  for each row execute function public.forum_bildirim_say();

-- Herkese açık liste (gizli oyunlar görünmez)
create view public.forum_oyun_listesi as
select o.id, o.yazar_id, o.baslik, o.kategori, o.aciklama, o.indirme_linki, o.virustotal_linki,
       o.olusturma, p.kullanici_adi,
       (select count(*) from public.forum_begeniler b where b.oyun_id = o.id) as begeni,
       (select count(*) from public.forum_yorumlar y where y.oyun_id = o.id) as yorum_sayisi
from public.forum_oyunlar o
join public.forum_profiller p on p.id = o.yazar_id
where not o.gizli;
grant select on public.forum_oyun_listesi to anon, authenticated;

-- Satır düzeyi güvenlik
alter table public.forum_profiller enable row level security;
alter table public.forum_oyunlar enable row level security;
alter table public.forum_yorumlar enable row level security;
alter table public.forum_begeniler enable row level security;
alter table public.forum_bildirimler enable row level security;

create policy profil_oku on public.forum_profiller for select using (true);
create policy oyun_kendi on public.forum_oyunlar for select to authenticated using (yazar_id = auth.uid());
create policy oyun_ekle on public.forum_oyunlar for insert to authenticated with check (yazar_id = auth.uid() and not gizli);
create policy oyun_sil on public.forum_oyunlar for delete to authenticated using (yazar_id = auth.uid());
create policy yorum_oku on public.forum_yorumlar for select using (true);
create policy yorum_ekle on public.forum_yorumlar for insert to authenticated with check (yazar_id = auth.uid());
create policy yorum_sil on public.forum_yorumlar for delete to authenticated using (yazar_id = auth.uid());
create policy begeni_oku on public.forum_begeniler for select to authenticated using (kullanici_id = auth.uid());
create policy begeni_ekle on public.forum_begeniler for insert to authenticated with check (kullanici_id = auth.uid());
create policy begeni_sil on public.forum_begeniler for delete to authenticated using (kullanici_id = auth.uid());
create policy bildirim_ekle on public.forum_bildirimler for insert to authenticated with check (kullanici_id = auth.uid());

-- İsteğe bağlı: eski "Oyun Fikirleri" tablolarını silmek için aşağıdaki satırların başındaki -- işaretlerini kaldırın.
-- drop view if exists public.fikir_puanlari;
-- drop function if exists public.fikir_oyu_ver;
-- drop table if exists public.fikir_oylari, public.fikir_yorumlari, public.oyun_fikirleri, public.fikir_kullanicilari;
