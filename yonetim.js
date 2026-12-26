// Yönetim paneli. Yetkiler veritabanında (RLS + fonksiyonlar) kontrol edilir; bu sayfada gizli anahtar yoktur.
(function () {
'use strict';
var U = 'https://efyscthgstvozcqadjjd.supabase.co';
var K = 'sb_publishable_qmnUCRDhPG7HNEN0ZS6Syg_4NpjR7wJ';
var db = supabase.createClient(U, K);
var $ = function (i) { return document.getElementById(i); };
var S = { u: null, ad: null };
var KAT = ['Aksiyon','Macera','Korku ve Gerilim','Bulmaca','Strateji','Rol Yapma (RPG)','Yarış','Simülasyon','Spor','Dövüş','Nişancı (FPS ve TPS)','Hayatta Kalma','Açık Dünya','Platform','Kelime ve Bilgi','Masa ve Kart Oyunları','Zeka ve Mantık','Eğitici Oyunlar','Çevrim İçi ve Çok Oyunculu','Tek Oyunculu','Sesli Oyunlar','Bağımsız Oyunlar (Indie)','Retro ve Klasik Oyunlar','Diğer'];
var BOL = [
  { k: 'ozet', ad: 'Özet', f: ozet },
  { k: 'program', ad: 'Programlar', f: programlar },
  { k: 'duyurum', ad: 'Duyuru', f: duyuruDuzenle },
  { k: 'kullanici', ad: 'Kullanıcılar', f: kullanicilar },
  { k: 'oyun', ad: 'Oyunlar', f: oyunlar },
  { k: 'yorum', ad: 'Forum yorumları', f: forumYorumlari },
  { k: 'pyorum', ad: 'Program yorumları', f: programYorumlari },
  { k: 'poy', ad: 'Program oyları', f: programOylari },
  { k: 'bildirim', ad: 'Bildirimler', f: bildirimler }
];

function h(t, a) {
  var e = document.createElement(t);
  for (var k in (a || {})) e.setAttribute(k, a[k]);
  for (var i = 2; i < arguments.length; i++) {
    [].concat(arguments[i]).forEach(function (c) {
      if (c !== null && c !== undefined && c !== false) e.appendChild(typeof c === 'object' ? c : document.createTextNode(c));
    });
  }
  return e;
}
function duyur(m, hata) {
  $('duyuru').textContent = ''; $('hata').textContent = '';
  setTimeout(function () { (hata ? $('hata') : $('duyuru')).textContent = m; }, 60);
}
function hm(e) { return (e && e.message) ? e.message : 'İşlem başarısız oldu.'; }
function ep(ad) { return ad.toLowerCase() + '@kullanici.bilgisayar-xi.vercel.app'; }
function tarih(s) { return s ? new Date(s).toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short' }) : 'Hiç';}
function kisalt(s, n) { s = (s || '').replace(/\s+/g, ' '); return s.length > n ? s.slice(0, n).trim() + '…' : s; }
function ad(r) { return (r && r.kullanici_adi) || 'Üye'; }
function programAdi(id) { var p = PROGRAMLAR.filter(function (x) { return x.id === id; })[0]; return p ? p.ad : id; }
// Etkilenen satır yoksa (yetki yoksa) sessizce geçme, hata döndür.
function sonuc(r) {
  if (r.error) return r.error;
  if (r.data && r.data.length === 0) return { message: 'Hiçbir kayıt değişmedi. yonetim-kurulum.sql çalıştırıldı mı ve hesabın yönetici mi?' };
  return null;
}

/* ---------- Pencere (dialog) yardımcıları ---------- */
function form(baslik, aciklama, alanlar, tamamEt) {
  return new Promise(function (res) {
    var d = document.createElement('dialog');
    d.setAttribute('aria-labelledby', 'dlg-baslik');
    var f = h('form', { method: 'dialog' });
    f.appendChild(h('h2', { id: 'dlg-baslik' }, baslik));
    if (aciklama) f.appendChild(h('p', 0, aciklama));
    var el = {};
    (alanlar || []).forEach(function (a) {
      var e;
      if (a.tur === 'textarea') e = h('textarea', { rows: '6' });
      else if (a.tur === 'select') { e = h('select'); a.secenekler.forEach(function (s) { e.appendChild(h('option', { value: s }, s)); }); }
      else e = h('input', { type: a.tur || 'text' });
      e.id = 'dlg-' + a.id; e.required = a.zorunlu !== false;
      if (a.min) e.setAttribute('minlength', a.min);
      if (a.max) e.setAttribute('maxlength', a.max);
      if (a.pattern) e.setAttribute('pattern', a.pattern);
      if (a.oto) e.setAttribute('autocomplete', a.oto);
      if (a.deger !== undefined) e.value = a.deger;
      el[a.id] = e;
      var row = h('div', { 'class': 'form-row' }, h('label', { 'for': e.id }, a.etiket), e);
      if (a.ipucu) { e.setAttribute('aria-describedby', e.id + '-i'); row.appendChild(h('span', { id: e.id + '-i', 'class': 'form-hint' }, a.ipucu)); }
      f.appendChild(row);
    });
    var tamam = h('button', { type: 'submit', 'class': 'btn' }, tamamEt || 'Kaydet');
    var vaz = h('button', { type: 'button', 'class': 'btn alt' }, 'Vazgeç');
    f.appendChild(h('div', { 'class': 'link-group' }, tamam, vaz));
    d.appendChild(f); document.body.appendChild(d);
    var out = null;
    f.onsubmit = function () { out = {}; for (var k in el) out[k] = el[k].value; };
    vaz.onclick = function () { d.close(); };
    d.onclose = function () { d.remove(); res(out); };
    d.showModal();
    var ilk = d.querySelector('input,textarea,select'); (ilk || tamam).focus();
  });
}
async function onay(baslik, mesaj, etiket) { return !!(await form(baslik, mesaj, [], etiket || 'Evet, devam et')); }

/* ---------- Giriş ---------- */
function girisGoster() {
  $('panel').hidden = true;
  var g = $('giris-alani'); g.textContent = '';
  var ka = h('input', { type: 'text', id: 'ka', required: '', autocomplete: 'username' });
  var sf = h('input', { type: 'password', id: 'sf', required: '', autocomplete: 'current-password' });
  var f = h('form', { 'class': 'contact-form' },
    h('h1', { tabindex: '-1', id: 'g-baslik' }, 'Yönetici girişi'),
    h('div', { 'class': 'form-row' }, h('label', { 'for': 'ka' }, 'Kullanıcı adı'), ka),
    h('div', { 'class': 'form-row' }, h('label', { 'for': 'sf' }, 'Şifre'), sf),
    h('button', { type: 'submit', 'class': 'btn' }, 'Giriş yap'));
  f.onsubmit = async function (e) {
    e.preventDefault();
    var r = await db.auth.signInWithPassword({ email: ep(ka.value.trim()), password: sf.value });
    if (r.error) { duyur('Kullanıcı adı veya şifre hatalı.', true); return; }
    basla();
  };
  g.appendChild(f); ka.focus();
}

async function basla() {
  var r = await db.auth.getSession(), s = r.data.session;
  if (!s) { girisGoster(); return; }
  S.u = s.user; S.ad = (s.user.user_metadata || {}).kullanici_adi;
  var y = await db.rpc('yonetici_mi');
  if (y.data !== true) {
    await db.auth.signOut();
    girisGoster();
    duyur('Bu hesap yönetici değil. Yönetici yetkisi için yonetim-kurulum.sql dosyasının sonundaki satırı çalıştır.', true);
    return;
  }
  $('giris-alani').textContent = '';
  await programlariYukle(db);
  panel();
}

function panel() {
  $('panel').hidden = false;
  $('kim').textContent = 'Giriş yapan: ' + S.ad;
  var nav = $('bolumler'); nav.textContent = '';
  var ul = h('ul', { 'class': 'forum-menu' });
  BOL.forEach(function (b) {
    var d = h('button', { type: 'button', 'class': 'panel-dugme', 'data-k': b.k }, b.ad);
    d.onclick = function () { ac(b.k); };
    ul.appendChild(h('li', 0, d));
  });
  var sfb = h('button', { type: 'button', 'class': 'panel-dugme' }, 'Şifremi değiştir');
  sfb.onclick = async function () {
    var v = await form('Şifremi değiştir', null, [
      { id: 'a', etiket: 'Yeni şifre', tur: 'password', min: 8, oto: 'new-password', ipucu: 'En az 8 karakter.' },
      { id: 'b', etiket: 'Yeni şifre (tekrar)', tur: 'password', min: 8, oto: 'new-password' }]);
    if (!v) return;
    if (v.a !== v.b) { duyur('İki şifre aynı değil, değiştirilmedi.', true); sfb.focus(); return; }
    var r = await db.auth.updateUser({ password: v.a });
    if (r.error) { duyur(hm(r.error), true); sfb.focus(); return; }
    duyur('Şifren değiştirildi.'); sfb.focus();
  };
  ul.appendChild(h('li', 0, sfb));
  var cik = h('button', { type: 'button', 'class': 'btn alt' }, 'Çıkış yap');
  cik.onclick = async function () { await db.auth.signOut(); S.u = null; $('kim').textContent = ''; $('govde').textContent = ''; nav.textContent = ''; girisGoster(); duyur('Çıkış yaptın.'); };
  ul.appendChild(h('li', 0, cik));
  nav.appendChild(ul);
  ac('ozet');
}
function ac(k) {
  [].forEach.call(document.querySelectorAll('.panel-dugme'), function (d) {
    if (d.getAttribute('data-k') === k) d.setAttribute('aria-current', 'page'); else d.removeAttribute('aria-current');
  });
  BOL.filter(function (b) { return b.k === k; })[0].f();
}

/* ---------- Genel liste bölümü: arama + tek duraklı liste + ayrıntı ve işlemler ---------- */
function listeBolumu(o) {
  var G = $('govde'); G.textContent = '';
  var t = h('h2', { tabindex: '-1' }, o.baslik); G.appendChild(t);
  if (o.aciklama) G.appendChild(h('p', { 'class': 'meta' }, o.aciklama));
  var rows = [], secili = null;
  var ara = h('input', { type: 'search', id: 'ara', maxlength: '60' });
  var sayi = h('p', { 'class': 'meta', 'aria-live': 'polite' });
  var sec = h('select', { 'class': 'liste', size: '12', 'aria-label': o.baslik + ' listesi' });
  var det = h('div', { id: 'detay' });
  var ustDugmeler = h('div', { 'class': 'link-group' });
  var yen = h('button', { type: 'button', 'class': 'btn alt' }, 'Listeyi yenile');
  ustDugmeler.appendChild(yen);

  var ctx = {
    yenile: yukle,
    odak: function () { sec.focus(); },
    sec: function (k) { secili = k; },
    // Bir işlemi çalıştırır; hata varsa gösterir, başarılıysa mesaj verip listeyi yeniler.
    islem: async function (fn, mesaj, korusec) {
      try {
        var e = await fn();
        if (e) { duyur(hm(e), true); return false; }
      } catch (x) { duyur(hm(x), true); return false; }
      if (!korusec) secili = null;
      await yukle(); duyur(mesaj); sec.focus();
      return true;
    }
  };
  if (o.ust) o.ust(ustDugmeler, ctx);
  G.appendChild(ustDugmeler);
  G.appendChild(h('div', { 'class': 'form-row' }, h('label', { 'for': 'ara' }, 'Ara (yazıp Enter\'a bas)'), ara));
  G.appendChild(sayi); G.appendChild(sec); G.appendChild(det);

  function ciz() {
    var q = ara.value.trim().toLowerCase(), n = 0;
    sec.textContent = '';
    rows.forEach(function (r) {
      var m = o.metin(r);
      if (q && m.toLowerCase().indexOf(q) < 0) return;
      var op = h('option', { value: r._k }, m);
      if (r._k === secili) op.selected = true;
      sec.appendChild(op); n++;
    });
    sayi.textContent = n + ' kayıt' + (n !== rows.length ? ' (toplam ' + rows.length + ')' : '') + '.';
    detayCiz();
  }
  function detayCiz() {
    det.textContent = '';
    var r = rows.filter(function (x) { return x._k === secili; })[0];
    if (!r) { det.appendChild(h('p', { 'class': 'meta' }, 'Ayrıntı ve işlemler için listeden bir kayıt seç.')); return; }
    o.detay(r, det, ctx);
  }
  async function yukle() {
    sayi.textContent = 'Yükleniyor...';
    var hataM = '';
    try { rows = await o.yukle(); rows.forEach(function (r) { r._k = o.anahtar(r); }); }
    catch (e) { rows = []; hataM = hm(e); duyur(hataM, true); }
    ciz();
    if (hataM) sayi.textContent = 'Liste yüklenemedi: ' + hataM;
    else if (!rows.length) sayi.textContent += ' Özet bölümünde bu türden kayıt görünüyorsa yetki sorunu vardır; yonetim-onarim.sql dosyasını çalıştır.';
  }
  ara.onchange = ciz;
  sec.onchange = function () { secili = sec.value; detayCiz(); };
  yen.onclick = async function () { await yukle(); duyur('Liste yenilendi.'); sec.focus(); };
  yukle().then(function () { t.focus(); });
}
function bilgi(det, baslik, ciftler) {
  det.appendChild(h('h3', 0, baslik));
  var dl = h('dl', { 'class': 'ayrinti' });
  ciftler.forEach(function (c) { dl.appendChild(h('dt', 0, c[0])); dl.appendChild(h('dd', { 'class': c[2] ? 'aciklama' : '' }, c[1])); });
  det.appendChild(dl);
}
function dugmeler(det, liste) {
  var kutu = h('div', { 'class': 'link-group' });
  liste.forEach(function (d) {
    if (!d) return;
    var b = h('button', { type: 'button', 'class': 'btn ' + (d[2] || 'alt') }, d[0]);
    b.onclick = d[1]; kutu.appendChild(b);
  });
  det.appendChild(kutu);
}

/* ---------- Özet ---------- */
async function ozet() {
  var G = $('govde'); G.textContent = '';
  var t = h('h2', { tabindex: '-1' }, 'Özet'); G.appendChild(t);
  var r = await db.rpc('admin_ozet');
  if (r.error) { duyur(hm(r.error), true); return; }
  var o = r.data, ul = h('ul', { 'class': 'kartlar' });
  [['Kullanıcı', o.kullanici], ['Yasaklı kullanıcı', o.yasakli], ['Oyun', o.oyun], ['Gizlenmiş oyun', o.gizli_oyun],
   ['Forum yorumu', o.forum_yorum], ['Program yorumu', o.program_yorum], ['Program oyu', o.program_oy], ['Bekleyen bildirim', o.bildirim]
  ].forEach(function (c) { ul.appendChild(h('li', 0, h('span', 0, c[0] + ': '), h('strong', 0, String(c[1])))); });
  G.appendChild(ul);
  var y = h('button', { type: 'button', 'class': 'btn alt' }, 'Yenile');
  y.onclick = function () { ozet(); duyur('Özet yenilendi.'); };
  G.appendChild(y);
  t.focus();
}

/* ---------- Programlar ---------- */
function kisaAd(s) {
  var tr = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u' };
  return s.toLocaleLowerCase('tr-TR').replace(/[çğıöşü]/g, function (c) { return tr[c]; })
    .replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/^-+|-+$/g, '');
}
function programAlanlari(p) {
  p = p || {};
  return [
    { id: 'ad', etiket: 'Program adı', deger: p.ad || '', min: 2, max: 120 },
    { id: 'kat', etiket: 'Tür', tur: 'select', secenekler: ['program', 'eklenti'], deger: p.kat || 'program' },
    { id: 'tur', etiket: 'Sürüm (isteğe bağlı)', deger: p.tur || '', zorunlu: false, max: 30 },
    { id: 'kisa', etiket: 'Mini özet', deger: p.kisa || '', min: 5, max: 300, ipucu: 'Listede görünen kısa açıklama.' },
    { id: 'aciklama', etiket: 'Ana açıklama', tur: 'textarea', deger: p.aciklama || '', zorunlu: false, max: 10000, ipucu: 'Programın kendi sayfasında görünür.' },
    { id: 'ek', etiket: 'Ek not (isteğe bağlı)', deger: p.ek || '', zorunlu: false, max: 500 },
    { id: 'indir', etiket: 'İndirme bağlantısı', tur: 'url', deger: p.indir || '', pattern: 'https://.+', max: 500 },
    { id: 'etiket', etiket: 'İndirme bağlantısının yazısı', deger: p.etiket || 'Programı indir', max: 80 },
    { id: 'kaynak', etiket: 'Kaynak kodu bağlantısı (isteğe bağlı)', tur: 'url', deger: p.kaynak || '', zorunlu: false, pattern: 'https://.+', max: 500 }
  ];
}
function programKaydi(v) {
  var o = {};
  Object.keys(v).forEach(function (k) { o[k] = v[k].trim(); });
  return o;
}
function programlar() {
  listeBolumu({
    baslik: 'Programlar',
    yukle: async function () {
      var r = await db.from('programlar').select('*').order('sira').order('olusturma');
      if (r.error) throw r.error;
      PROGRAMLAR = r.data; return r.data.slice();
    },
    anahtar: function (r) { return r.id; },
    metin: function (r) { return r.ad + ' - ' + r.kat; },
    ust: function (kutu, c) {
      var b = h('button', { type: 'button', 'class': 'btn' }, 'Yeni program ekle');
      b.onclick = async function () {
        var v = await form('Yeni program ekle', null, programAlanlari(), 'Ekle');
        if (!v) return;
        var o = programKaydi(v);
        o.id = kisaAd(o.ad) || 'program-' + Date.now();
        c.islem(async function () {
          var e = (await db.from('programlar').insert(o)).error;
          if (e && e.code === '23505') return { message: 'Bu adla bir program zaten var.' };
          return e;
        }, 'Program eklendi.');
      };
      kutu.insertBefore(b, kutu.firstChild);
    },
    detay: function (r, det, c) {
      bilgi(det, r.ad, [['Mini özet', r.kisa], ['Ana açıklama', r.aciklama || 'Yok', true], ['İndirme bağlantısı', r.indir]]);
      dugmeler(det, [
        ['Düzenle', async function () {
          var v = await form('Programı düzenle', null, programAlanlari(r));
          if (v) c.islem(async function () { return sonuc(await db.from('programlar').update(programKaydi(v)).eq('id', r.id).select('id')); }, 'Program güncellendi.', true);
        }],
        ['Sil', async function () {
          if (!(await onay('Programı sil', r.ad + ' siteden kaldırılacak.', 'Sil'))) return;
          c.islem(async function () { return sonuc(await db.from('programlar').delete().eq('id', r.id).select('id')); }, 'Program silindi.');
        }, 'tehlike']
      ]);
    }
  });
}

/* ---------- Duyuru ---------- */
async function duyuruDuzenle() {
  var G = $('govde'); G.textContent = '';
  var t = h('h2', { tabindex: '-1' }, 'Duyuru'); G.appendChild(t);
  var r = await db.from('site_ayarlari').select('deger').eq('anahtar', 'duyuru').maybeSingle();
  if (r.error) { duyur(hm(r.error), true); return; }
  var ta = h('textarea', { id: 'duyuru-metni', rows: '8', maxlength: '3000' });
  ta.value = r.data ? r.data.deger : '';
  var b = h('button', { type: 'button', 'class': 'btn' }, 'Duyuruyu kaydet');
  b.onclick = async function () {
    var e = sonuc(await db.from('site_ayarlari').upsert({ anahtar: 'duyuru', deger: ta.value.trim() }).select('anahtar'));
    duyur(e ? hm(e) : 'Duyuru kaydedildi.', !!e);
  };
  G.appendChild(h('div', { 'class': 'form-row' }, h('label', { 'for': 'duyuru-metni' }, 'Ana sayfadaki "Siteden not" metni'), ta));
  G.appendChild(b);
  t.focus();
}

/* ---------- Kullanıcılar ---------- */
function yasakOzeti(b) {
  var l = [['site', 'site'], ['oyun', 'oyun'], ['sohbet', 'sohbet']].filter(function (k) { return b[k[0]]; }).map(function (k) { return k[1]; });
  return l.length ? ' (yasak: ' + l.join(' ve ') + ')' : '';
}
function kullanicilar() {
  listeBolumu({
    baslik: 'Kullanıcılar',
    aciklama: 'Takma ad, şifre, yasak ve yönetici işlemleri. Hesabı silmek ona bağlı her şeyi de siler.',
    yukle: async function () {
      var r = await db.rpc('admin_kullanicilar'); if (r.error) throw r.error;
      var y = await db.rpc('admin_yasaklar'); if (y.error) throw y.error;
      var m = {}; y.data.forEach(function (x) { m[x.id] = x; });
      r.data.forEach(function (x) { x.ban = m[x.id] || {}; });
      return r.data;
    },
    anahtar: function (r) { return r.id; },
    metin: function (r) { return r.kullanici_adi + (r.yonetici ? ' (yönetici)' : '') + yasakOzeti(r.ban) + ' - ' + r.oyun_sayisi + ' oyun, ' + r.yorum_sayisi + ' yorum'; },
    detay: function (r, det, c) {
      var ben = r.id === S.u.id;
      bilgi(det, r.kullanici_adi, [
        ['Kayıt tarihi', tarih(r.olusturma)], ['Son giriş', tarih(r.son_giris)],
        ['Oyun sayısı', String(r.oyun_sayisi)], ['Yorum sayısı', String(r.yorum_sayisi)],
        ['Durum', (r.yonetici ? 'Yönetici' : 'Üye') + yasakOzeti(r.ban)],
        ['Yasak bitişi', r.yasakli ? (r.ban.bitis ? tarih(r.ban.bitis * 1000) : 'Süresiz') : 'Yasak yok'],
        ['Yasak sebebi', r.ban.sebep || 'Yok']
      ]);
      if (ben) det.appendChild(h('p', { 'class': 'not' }, 'Bu senin hesabın. Güvenlik için kendini yasaklayamaz, yetkini alamaz ya da hesabını silemezsin. Bu işlemleri görmek için listeden başka bir kullanıcı seç.'));
      dugmeler(det, [
        ['Takma adı değiştir', async function () {
          var v = await form('Takma adı değiştir', 'Giriş adresi de yeni ada göre değişir; kullanıcı bundan sonra yeni adıyla giriş yapar.',
            [{ id: 'ad', etiket: 'Yeni kullanıcı adı', deger: r.kullanici_adi, min: 3, max: 20, pattern: '[A-Za-z0-9_]{3,20}', ipucu: '3-20 karakter: İngilizce harf, rakam, alt çizgi.' }]);
          if (v) c.islem(async function () { return (await db.rpc('admin_nick_degistir', { p_id: r.id, p_yeni: v.ad.trim() })).error; }, 'Takma ad değiştirildi.', true);
        }],
        ['Şifre belirle', async function () {
          var v = await form('Yeni şifre belirle', 'Kullanıcının açık oturumları kapanır. Şifreyi ona sen iletmelisin.',
            [{ id: 'sf', etiket: 'Yeni şifre', tur: 'text', min: 8, ipucu: 'En az 8 karakter. Kutu açık yazıldığı için ekran okuyucuyla kontrol edebilirsin.' }]);
          if (v) c.islem(async function () { return (await db.rpc('admin_sifre_belirle', { p_id: r.id, p_sifre: v.sf })).error; }, 'Şifre değiştirildi.', true);
        }],
        ben ? null : ['Yasak ayarları', async function () {
          var sureler = { 'Süresiz': null, '1 saat': 1, '1 gün': 24, '1 hafta': 168, '30 gün': 720 };
          if (r.yasakli && r.ban.bitis) sureler['Mevcut bitiş kalsın'] = -1;
          var durum = function (id, etiket, acik) {
            return { id: id, etiket: etiket, tur: 'select', secenekler: ['serbest', 'yasaklı'], deger: acik ? 'yasaklı' : 'serbest' };
          };
          var v = await form('Yasak ayarları: ' + r.kullanici_adi, 'Hepsini serbest yaparsan yasak kalkar.', [
            durum('site', 'Site', r.ban.site), durum('oyun', 'Oyun', r.ban.oyun), durum('sohbet', 'Oyun sohbeti', r.ban.sohbet),
            { id: 'sure', etiket: 'Süre', tur: 'select', secenekler: Object.keys(sureler),
              deger: sureler['Mevcut bitiş kalsın'] === -1 ? 'Mevcut bitiş kalsın' : 'Süresiz' },
            { id: 'sebep', etiket: 'Sebep (isteğe bağlı)', deger: r.ban.sebep || '', zorunlu: false, max: 200 }]);
          if (!v) return;
          c.islem(async function () {
            return (await db.rpc('admin_yasak_ayarla', { p_id: r.id, p_site: v.site === 'yasaklı', p_oyun: v.oyun === 'yasaklı',
              p_sohbet: v.sohbet === 'yasaklı', p_saat: sureler[v.sure], p_sebep: v.sebep })).error;
          }, 'Yasak ayarları kaydedildi.', true);
        }],
        ben ? null : [r.yonetici ? 'Yönetici yetkisini al' : 'Yönetici yap', async function () {
          if (!(await onay(r.yonetici ? 'Yetkiyi al' : 'Yönetici yap', r.kullanici_adi + (r.yonetici ? ' artık yönetici olmayacak.' : ' tüm yönetim işlemlerini yapabilecek.')))) return;
          c.islem(async function () { return (await db.rpc('admin_yonetici_ayarla', { p_id: r.id, p_durum: !r.yonetici })).error; }, 'Yetki güncellendi.', true);
        }],
        ben ? null : ['Hesabı sil', async function () {
          var v = await form('Hesabı sil', 'Bu işlem geri alınamaz. Kullanıcının oyunları, yorumları, oyları ve bildirimleri de silinir.',
            [{ id: 'on', etiket: 'Onaylamak için kullanıcı adını yaz: ' + r.kullanici_adi }], 'Hesabı sil');
          if (!v) return;
          if (v.on.trim().toLowerCase() !== r.kullanici_adi.toLowerCase()) { duyur('Yazdığın ad eşleşmedi, silinmedi.', true); return; }
          c.islem(async function () { return (await db.rpc('admin_kullanici_sil', { p_id: r.id })).error; }, 'Hesap silindi.');
        }, 'tehlike']
      ]);
    }
  });
}

/* ---------- Oyunlar ---------- */
function oyunAlanlari(o) {
  o = o || {};
  return [
    { id: 'baslik', etiket: 'Oyunun adı', deger: o.baslik || '', min: 3, max: 100 },
    { id: 'kategori', etiket: 'Kategori', tur: 'select', secenekler: KAT, deger: o.kategori || KAT[0] },
    { id: 'aciklama', etiket: 'Açıklama', tur: 'textarea', deger: o.aciklama || '', min: 20, max: 3000, ipucu: 'En az 20 karakter.' },
    { id: 'link', etiket: 'İndirme bağlantısı', tur: 'url', deger: o.indirme_linki || '', max: 500, pattern: 'https://.+', ipucu: 'https:// ile başlamalı.' }
  ];
}
function oyunlar() {
  listeBolumu({
    baslik: 'Oyunlar',
    aciklama: 'Gizlenmiş oyunlar da burada görünür.',
    yukle: async function () {
      var r = await db.from('forum_oyunlar').select('id,baslik,kategori,aciklama,indirme_linki,gizli,olusturma,yazar_id,forum_profiller!yazar_id(kullanici_adi)').order('olusturma', { ascending: false }).limit(500);
      if (r.error) throw r.error; return r.data;
    },
    anahtar: function (r) { return r.id; },
    metin: function (r) { return (r.gizli ? '[Gizli] ' : '') + r.baslik + ' - ' + r.kategori + ' - ' + ad(r.forum_profiller); },
    ust: function (kutu, c) {
      var b = h('button', { type: 'button', 'class': 'btn' }, 'Yeni oyun ekle');
      b.onclick = async function () {
        var v = await form('Yeni oyun ekle', null, oyunAlanlari(), 'Ekle');
        if (v) c.islem(async function () {
          return (await db.from('forum_oyunlar').insert({ baslik: v.baslik.trim(), kategori: v.kategori, aciklama: v.aciklama.trim(), indirme_linki: v.link.trim(), ucretsiz_onay: true, temiz_onay: true })).error;
        }, 'Oyun eklendi.');
      };
      kutu.insertBefore(b, kutu.firstChild);
    },
    detay: function (r, det, c) {
      bilgi(det, r.baslik, [['Kategori', r.kategori], ['Paylaşan', ad(r.forum_profiller)], ['Tarih', tarih(r.olusturma)],
        ['Durum', r.gizli ? 'Gizli' : 'Yayında'], ['İndirme bağlantısı', r.indirme_linki], ['Açıklama', r.aciklama, true]]);
      dugmeler(det, [
        ['Düzenle', async function () {
          var v = await form('Oyunu düzenle', null, oyunAlanlari(r));
          if (v) c.islem(async function () {
            return sonuc(await db.from('forum_oyunlar').update({ baslik: v.baslik.trim(), kategori: v.kategori, aciklama: v.aciklama.trim(), indirme_linki: v.link.trim() }).eq('id', r.id).select('id'));
          }, 'Oyun güncellendi.', true);
        }],
        [r.gizli ? 'Göster (yayına al)' : 'Gizle', function () {
          c.islem(async function () { return sonuc(await db.from('forum_oyunlar').update({ gizli: !r.gizli }).eq('id', r.id).select('id')); }, r.gizli ? 'Oyun yayına alındı.' : 'Oyun gizlendi.', true);
        }],
        ['Sil', async function () {
          if (!(await onay('Oyunu sil', '"' + r.baslik + '" ve yorumları silinecek. Geri alınamaz.', 'Sil'))) return;
          c.islem(async function () { return sonuc(await db.from('forum_oyunlar').delete().eq('id', r.id).select('id')); }, 'Oyun silindi.');
        }, 'tehlike']
      ]);
      det.appendChild(h('p', 0, h('a', { href: 'oyun-forumu.html#/oyun/' + r.id, target: '_blank', rel: 'noopener noreferrer' }, 'Sitede aç', h('span', { 'class': 'gizli' }, ' (yeni sekmede açılır)'))));
    }
  });
}

/* ---------- Yorumlar (forum ve program için ortak mantık) ---------- */
function yorumBolumu(tablo, baslik, yuk, metinFn, ustBaslik) {
  listeBolumu({
    baslik: baslik,
    yukle: async function () { var r = await yuk(); if (r.error) throw r.error; return r.data; },
    anahtar: function (r) { return r.id; },
    metin: metinFn,
    detay: function (r, det, c) {
      bilgi(det, ustBaslik(r), [['Yazan', ad(r.forum_profiller)], ['Tarih', tarih(r.olusturma)], ['Yorum', r.metin, true]]);
      dugmeler(det, [
        ['Düzenle', async function () {
          var v = await form('Yorumu düzenle', null, [{ id: 'm', etiket: 'Yorum', tur: 'textarea', deger: r.metin, min: 2, max: 1500 }]);
          if (v) c.islem(async function () { return sonuc(await db.from(tablo).update({ metin: v.m.trim() }).eq('id', r.id).select('id')); }, 'Yorum güncellendi.', true);
        }],
        ['Sil', async function () {
          if (!(await onay('Yorumu sil', 'Bu yorum silinecek.', 'Sil'))) return;
          c.islem(async function () { return sonuc(await db.from(tablo).delete().eq('id', r.id).select('id')); }, 'Yorum silindi.');
        }, 'tehlike']
      ]);
    }
  });
}
function forumYorumlari() {
  yorumBolumu('forum_yorumlar', 'Forum yorumları',
    function () { return db.from('forum_yorumlar').select('id,metin,olusturma,forum_profiller!yazar_id(kullanici_adi),forum_oyunlar!oyun_id(baslik)').order('olusturma', { ascending: false }).limit(500); },
    function (r) { return ((r.forum_oyunlar && r.forum_oyunlar.baslik) || 'Oyun') + ' - ' + ad(r.forum_profiller) + ': ' + kisalt(r.metin, 70); },
    function (r) { return (r.forum_oyunlar && r.forum_oyunlar.baslik) || 'Yorum'; });
}
function programYorumlari() {
  yorumBolumu('program_yorumlari', 'Program yorumları',
    function () { return db.from('program_yorumlari').select('id,program_id,metin,olusturma,forum_profiller!yazar_id(kullanici_adi)').order('olusturma', { ascending: false }).limit(500); },
    function (r) { return programAdi(r.program_id) + ' - ' + ad(r.forum_profiller) + ': ' + kisalt(r.metin, 70); },
    function (r) { return programAdi(r.program_id); });
}

/* ---------- Program oyları ---------- */
function programOylari() {
  listeBolumu({
    baslik: 'Program oyları',
    yukle: async function () {
      var r = await db.from('program_oylari').select('program_id,kullanici_id,oy,forum_profiller!kullanici_id(kullanici_adi)').limit(1000);
      if (r.error) throw r.error; return r.data;
    },
    anahtar: function (r) { return r.program_id + '|' + r.kullanici_id; },
    metin: function (r) { return programAdi(r.program_id) + ' - ' + ad(r.forum_profiller) + ': ' + (r.oy === 1 ? 'Beğeni' : 'Beğenmeme'); },
    detay: function (r, det, c) {
      bilgi(det, programAdi(r.program_id), [['Oy veren', ad(r.forum_profiller)], ['Oy', r.oy === 1 ? 'Beğeni' : 'Beğenmeme']]);
      dugmeler(det, [
        [r.oy === 1 ? 'Beğenmemeye çevir' : 'Beğeniye çevir', function () {
          c.islem(async function () { return sonuc(await db.from('program_oylari').update({ oy: -r.oy }).eq('program_id', r.program_id).eq('kullanici_id', r.kullanici_id).select('program_id')); }, 'Oy değiştirildi.', true);
        }],
        ['Oyu sil', async function () {
          if (!(await onay('Oyu sil', 'Bu oy silinecek.', 'Sil'))) return;
          c.islem(async function () { return sonuc(await db.from('program_oylari').delete().eq('program_id', r.program_id).eq('kullanici_id', r.kullanici_id).select('program_id')); }, 'Oy silindi.');
        }, 'tehlike']
      ]);
    }
  });
}

/* ---------- Bildirimler ---------- */
function bildirimler() {
  listeBolumu({
    baslik: 'Bildirimler',
    aciklama: 'Bir oyun 3 farklı üye tarafından bildirilirse otomatik gizlenir. İncelemeyi burada yaparsın.',
    yukle: async function () {
      var r = await db.from('forum_bildirimler').select('oyun_id,kullanici_id,neden,olusturma,forum_oyunlar!oyun_id(baslik,gizli),forum_profiller!kullanici_id(kullanici_adi)').order('olusturma', { ascending: false }).limit(500);
      if (r.error) throw r.error; return r.data;
    },
    anahtar: function (r) { return r.oyun_id + '|' + r.kullanici_id; },
    metin: function (r) { return ((r.forum_oyunlar && r.forum_oyunlar.gizli) ? '[Gizli] ' : '') + ((r.forum_oyunlar && r.forum_oyunlar.baslik) || 'Oyun') + ' - ' + r.neden + ' - ' + ad(r.forum_profiller); },
    detay: function (r, det, c) {
      var o = r.forum_oyunlar || {};
      bilgi(det, o.baslik || 'Oyun', [['Neden', r.neden], ['Bildiren', ad(r.forum_profiller)], ['Tarih', tarih(r.olusturma)], ['Oyun durumu', o.gizli ? 'Gizli' : 'Yayında']]);
      dugmeler(det, [
        ['Bu bildirimi sil', function () {
          c.islem(async function () { return sonuc(await db.from('forum_bildirimler').delete().eq('oyun_id', r.oyun_id).eq('kullanici_id', r.kullanici_id).select('oyun_id')); }, 'Bildirim silindi.');
        }],
        ['Oyun temiz: bildirimleri sil ve yayına al', async function () {
          if (!(await onay('Oyun temiz', 'Bu oyunun tüm bildirimleri silinecek ve oyun yayına alınacak.'))) return;
          c.islem(async function () {
            var a = await db.from('forum_bildirimler').delete().eq('oyun_id', r.oyun_id).select('oyun_id'); if (a.error) return a.error;
            return sonuc(await db.from('forum_oyunlar').update({ gizli: false }).eq('id', r.oyun_id).select('id'));
          }, 'Bildirimler silindi, oyun yayında.');
        }],
        [o.gizli ? 'Oyunu yayına al' : 'Oyunu gizle', function () {
          c.islem(async function () { return sonuc(await db.from('forum_oyunlar').update({ gizli: !o.gizli }).eq('id', r.oyun_id).select('id')); }, 'Oyun durumu güncellendi.', true);
        }],
        ['Oyunu sil', async function () {
          if (!(await onay('Oyunu sil', '"' + (o.baslik || 'Oyun') + '" ve ona ait her şey silinecek.', 'Sil'))) return;
          c.islem(async function () { return sonuc(await db.from('forum_oyunlar').delete().eq('id', r.oyun_id).select('id')); }, 'Oyun silindi.');
        }, 'tehlike']
      ]);
    }
  });
}

basla();
})();
