-- Yönetim paneli kurulumu
-- Supabase SQL Editor'de bir kez çalıştırın.
-- Önce forum-kurulum.sql ve program-kurulum.sql çalıştırılmış olmalı.
-- En altta kendi hesabınızı yönetici yapan satır var; kullanıcı adınızı yazıp onu da çalıştırın.

-- ---------- Yönetici listesi ve yardımcı fonksiyonlar ----------
create table if not exists public.forum_yoneticiler (
  id uuid primary key references auth.users(id) on delete cascade
);
alter table public.forum_yoneticiler enable row level security;
-- Bu tabloya hiçbir politika verilmedi: doğrudan okunamaz/yazılamaz, yalnızca aşağıdaki fonksiyonlarla yönetilir.

alter table public.forum_profiller add column if not exists yasakli boolean not null default false;

create or replace function public.yonetici_mi() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.forum_yoneticiler where id = auth.uid());
$$;

create or replace function public.yasakli_mi() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select yasakli from public.forum_profiller where id = auth.uid()), false);
$$;

create or replace function public.admin_kontrol() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.yonetici_mi() then
    raise exception 'Bu işlem için yönetici olmalısın.' using errcode = '42501';
  end if;
end $$;

-- ---------- Yönetici için tüm tablolarda tam yetki (yalnızca yöneticiler) ----------
drop policy if exists oyun_admin on public.forum_oyunlar;
create policy oyun_admin on public.forum_oyunlar for all to authenticated using (public.yonetici_mi()) with check (public.yonetici_mi());
drop policy if exists yorum_admin on public.forum_yorumlar;
create policy yorum_admin on public.forum_yorumlar for all to authenticated using (public.yonetici_mi()) with check (public.yonetici_mi());
drop policy if exists begeni_admin on public.forum_begeniler;
create policy begeni_admin on public.forum_begeniler for all to authenticated using (public.yonetici_mi()) with check (public.yonetici_mi());
drop policy if exists bildirim_admin on public.forum_bildirimler;
create policy bildirim_admin on public.forum_bildirimler for all to authenticated using (public.yonetici_mi()) with check (public.yonetici_mi());
drop policy if exists pyorum_admin on public.program_yorumlari;
create policy pyorum_admin on public.program_yorumlari for all to authenticated using (public.yonetici_mi()) with check (public.yonetici_mi());
drop policy if exists poy_admin on public.program_oylari;
create policy poy_admin on public.program_oylari for all to authenticated using (public.yonetici_mi()) with check (public.yonetici_mi());

-- ---------- Yasaklı kullanıcı: paylaşım, yorum, beğeni, bildirim ve oy veremez ----------
drop policy if exists oyun_ekle on public.forum_oyunlar;
create policy oyun_ekle on public.forum_oyunlar for insert to authenticated
  with check (yazar_id = auth.uid() and not gizli and not public.yasakli_mi());
drop policy if exists yorum_ekle on public.forum_yorumlar;
create policy yorum_ekle on public.forum_yorumlar for insert to authenticated
  with check (yazar_id = auth.uid() and not public.yasakli_mi());
drop policy if exists begeni_ekle on public.forum_begeniler;
create policy begeni_ekle on public.forum_begeniler for insert to authenticated
  with check (kullanici_id = auth.uid() and not public.yasakli_mi());
drop policy if exists bildirim_ekle on public.forum_bildirimler;
create policy bildirim_ekle on public.forum_bildirimler for insert to authenticated
  with check (kullanici_id = auth.uid() and not public.yasakli_mi());
drop policy if exists pyorum_ekle on public.program_yorumlari;
create policy pyorum_ekle on public.program_yorumlari for insert to authenticated
  with check (yazar_id = auth.uid() and not public.yasakli_mi());
drop policy if exists poy_ekle on public.program_oylari;
create policy poy_ekle on public.program_oylari for insert to authenticated
  with check (kullanici_id = auth.uid() and not public.yasakli_mi());
drop policy if exists poy_guncelle on public.program_oylari;
create policy poy_guncelle on public.program_oylari for update to authenticated
  using (kullanici_id = auth.uid()) with check (kullanici_id = auth.uid() and not public.yasakli_mi());

-- ---------- Yönetici işlemleri (kullanıcı hesabı gibi auth tablolarına dokunanlar) ----------
create or replace function public.admin_ozet() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.admin_kontrol();
  return jsonb_build_object(
    'kullanici',    (select count(*) from public.forum_profiller),
    'yasakli',      (select count(*) from public.forum_profiller where yasakli),
    'oyun',         (select count(*) from public.forum_oyunlar),
    'gizli_oyun',   (select count(*) from public.forum_oyunlar where gizli),
    'forum_yorum',  (select count(*) from public.forum_yorumlar),
    'program_yorum',(select count(*) from public.program_yorumlari),
    'program_oy',   (select count(*) from public.program_oylari),
    'bildirim',     (select count(*) from public.forum_bildirimler)
  );
end $$;

create or replace function public.admin_kullanicilar()
returns table (id uuid, kullanici_adi text, olusturma timestamptz, son_giris timestamptz,
               yasakli boolean, yonetici boolean, oyun_sayisi bigint, yorum_sayisi bigint)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  perform public.admin_kontrol();
  return query
  select p.id, p.kullanici_adi, p.olusturma, u.last_sign_in_at, p.yasakli,
         exists (select 1 from public.forum_yoneticiler y where y.id = p.id),
         (select count(*) from public.forum_oyunlar o where o.yazar_id = p.id),
         (select count(*) from public.forum_yorumlar c where c.yazar_id = p.id)
           + (select count(*) from public.program_yorumlari d where d.yazar_id = p.id)
  from public.forum_profiller p
  join auth.users u on u.id = p.id
  order by p.olusturma desc;
end $$;

-- Takma ad değişince giriş adresi (kullanıcıadı@kullanici.bilgisayar-xi.vercel.app) de değişmeli,
-- yoksa kullanıcı yeni adıyla giriş yapamaz. Bu fonksiyon ikisini birlikte günceller.
create or replace function public.admin_nick_degistir(p_id uuid, p_yeni text) returns void
language plpgsql security definer set search_path = public, auth as $$
declare v_eski_mail text; v_mail text;
begin
  perform public.admin_kontrol();
  if p_yeni !~ '^[A-Za-z0-9_]{3,20}$' then
    raise exception 'Kullanıcı adı 3-20 karakter olmalı: yalnızca İngilizce harf, rakam ve alt çizgi.';
  end if;
  if exists (select 1 from public.forum_profiller where lower(kullanici_adi) = lower(p_yeni) and id <> p_id) then
    raise exception 'Bu kullanıcı adı zaten alınmış.';
  end if;
  select email into v_eski_mail from auth.users where id = p_id;
  if not found then raise exception 'Kullanıcı bulunamadı.'; end if;
  v_mail := lower(p_yeni) || '@kullanici.bilgisayar-xi.vercel.app';
  update public.forum_profiller set kullanici_adi = p_yeni where id = p_id;
  update auth.users
     set email = v_mail,
         raw_user_meta_data = jsonb_set(coalesce(raw_user_meta_data, '{}'::jsonb), '{kullanici_adi}', to_jsonb(p_yeni)),
         updated_at = now()
   where id = p_id;
  update auth.identities
     set identity_data = jsonb_set(identity_data, '{email}', to_jsonb(v_mail)),
         provider_id = case when provider_id = v_eski_mail then v_mail else provider_id end,
         updated_at = now()
   where user_id = p_id and provider = 'email';
end $$;

create or replace function public.admin_sifre_belirle(p_id uuid, p_sifre text) returns void
language plpgsql security definer set search_path = public, auth, extensions as $$
begin
  perform public.admin_kontrol();
  if char_length(p_sifre) < 8 then raise exception 'Şifre en az 8 karakter olmalı.'; end if;
  update auth.users set encrypted_password = crypt(p_sifre, gen_salt('bf')), updated_at = now() where id = p_id;
  if not found then raise exception 'Kullanıcı bulunamadı.'; end if;
  delete from auth.sessions where user_id = p_id;  -- açık oturumlar kapanır
end $$;

create or replace function public.admin_yasakla(p_id uuid, p_durum boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.admin_kontrol();
  if p_id = auth.uid() then raise exception 'Kendini yasaklayamazsın.'; end if;
  update public.forum_profiller set yasakli = p_durum where id = p_id;
end $$;

create or replace function public.admin_yonetici_ayarla(p_id uuid, p_durum boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.admin_kontrol();
  if p_durum then
    insert into public.forum_yoneticiler (id) values (p_id) on conflict do nothing;
  else
    if p_id = auth.uid() then raise exception 'Kendi yönetici yetkini kaldıramazsın.'; end if;
    delete from public.forum_yoneticiler where id = p_id;
  end if;
end $$;

-- Hesabı ve ona bağlı her şeyi (oyunlar, yorumlar, oylar, bildirimler) siler.
create or replace function public.admin_kullanici_sil(p_id uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  perform public.admin_kontrol();
  if p_id = auth.uid() then raise exception 'Kendi hesabını burada silemezsin.'; end if;
  delete from auth.users where id = p_id;
end $$;

-- Bu fonksiyonlar yalnızca giriş yapmış kullanıcılara açık; içeride yine yönetici kontrolü yapılıyor.
revoke execute on function public.admin_ozet() from public, anon;
revoke execute on function public.admin_kullanicilar() from public, anon;
revoke execute on function public.admin_nick_degistir(uuid, text) from public, anon;
revoke execute on function public.admin_sifre_belirle(uuid, text) from public, anon;
revoke execute on function public.admin_yasakla(uuid, boolean) from public, anon;
revoke execute on function public.admin_yonetici_ayarla(uuid, boolean) from public, anon;
revoke execute on function public.admin_kullanici_sil(uuid) from public, anon;
grant execute on function public.admin_ozet() to authenticated;
grant execute on function public.admin_kullanicilar() to authenticated;
grant execute on function public.admin_nick_degistir(uuid, text) to authenticated;
grant execute on function public.admin_sifre_belirle(uuid, text) to authenticated;
grant execute on function public.admin_yasakla(uuid, boolean) to authenticated;
grant execute on function public.admin_yonetici_ayarla(uuid, boolean) to authenticated;
grant execute on function public.admin_kullanici_sil(uuid) to authenticated;
grant execute on function public.yonetici_mi() to authenticated;

-- ---------- BİR KEZ: kendi hesabını yönetici yap ----------
-- KULLANICI_ADIN yerine forumdaki kullanıcı adını yaz, sonra bu satırı çalıştır.
insert into public.forum_yoneticiler (id)
select id from public.forum_profiller where lower(kullanici_adi) = lower('KULLANICI_ADIN')
on conflict do nothing;
