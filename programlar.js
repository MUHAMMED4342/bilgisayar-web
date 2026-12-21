// Programlar / Eklentiler listesi ve program ayrıntı sayfası (beğeni, beğenmeme, yorum)
(function () {
'use strict';
var U = 'https://efyscthgstvozcqadjjd.supabase.co';
var K = 'sb_publishable_qmnUCRDhPG7HNEN0ZS6Syg_4NpjR7wJ';
var db = window.supabase ? supabase.createClient(U, K) : null;
var $ = function (i) { return document.getElementById(i); };
var S = { u: null, ad: null }, MESGUL = false;
var mod = $('icerik').getAttribute('data-kat');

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
  var d = $('duyuru'), x = $('hata');
  if (!d || !x) return;
  d.textContent = ''; x.textContent = '';
  setTimeout(function () { (hata ? x : d).textContent = m; }, 60);
}
function hm(e) {
  var m = ((e && e.message) || '').toLowerCase();
  if (m.indexOf('row-level') > -1 || m.indexOf('permission') > -1) return 'Bu işlem için giriş yapmış olman gerekiyor.';
  if (m.indexOf('check constraint') > -1) return 'Girdiğin bilgi izin verilen biçime uymuyor.';
  if (m.indexOf('fetch') > -1) return 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.';
  return 'İşlem başarısız oldu. Lütfen tekrar dene.';
}
function tarih(s) { return new Date(s).toLocaleDateString('tr-TR', { dateStyle: 'long' }); }
function bul(id) { return PROGRAMLAR.filter(function (p) { return p.id === id; })[0]; }

async function ozetler() {
  var o = {};
  if (!db) return o;
  var r = await db.from('program_ozet').select('*');
  (r.data || []).forEach(function (x) { o[x.program_id] = x; });
  return o;
}
function ozetYazi(x) {
  x = x || {};
  return (x.begeni || 0) + ' beğeni, ' + (x.begenmeme || 0) + ' beğenmeme, ' + (x.yorum || 0) + ' yorum';
}

/* ---------- Liste ---------- */
async function liste() {
  var alan = $('liste');
  await programlariYukle(db);
  var ps = PROGRAMLAR.filter(function (p) { return p.kat === mod; });
  var ul = h('ul', { 'class': 'oyun-listesi' });
  var metalar = {};
  ps.forEach(function (p) {
    var meta = h('p', { 'class': 'meta' }, p.tur ? p.tur : '');
    metalar[p.id] = meta;
    ul.appendChild(h('li', 0, h('div', { 'class': 'oyun-icerik' },
      h('h3', 0, h('a', { href: 'program.html?id=' + encodeURIComponent(p.id) }, p.ad)),
      h('p', 0, p.kisa), meta)));
  });
  alan.appendChild(ul);
  try {
    var o = await ozetler();
    ps.forEach(function (p) {
      metalar[p.id].textContent = (p.tur ? p.tur + ', ' : '') + ozetYazi(o[p.id]);
    });
  } catch (e) { console.error(e); }
}

/* ---------- Ayrıntı ---------- */
async function oturum() {
  if (!db) return;
  var r = await db.auth.getSession(), s = r.data.session;
  S.u = s ? s.user : null;
  S.ad = s ? (s.user.user_metadata || {}).kullanici_adi : null;
}

async function detay() {
  var id = new URLSearchParams(location.search).get('id') || '';
  await programlariYukle(db);
  var p = bul(id), G = $('p-icerik'), t = $('p-baslik');
  if (!p) {
    t.textContent = 'Program bulunamadı';
    G.appendChild(h('p', 0, h('a', { href: 'programlar.html' }, 'Programlar sayfasına dön')));
    t.focus(); return;
  }
  document.title = p.ad + ' - Programlar Sitesi';
  t.textContent = p.ad + (p.tur ? ' ' + p.tur : '');
  $('p-kisa').textContent = p.kisa;
  if (p.aciklama) G.appendChild(h('div', 0, h('h2', 0, 'Açıklama'), h('p', { 'class': 'aciklama' }, p.aciklama)));
  if (p.ek) G.appendChild(h('p', 0, p.ek));
  G.appendChild(h('ul', { 'class': 'link-group' },
    h('li', 0, h('a', { 'class': 'download-link', href: p.indir }, p.etiket, h('span', { 'class': 'gizli' }, ': ' + p.ad))),
    p.kaynak && h('li', 0, h('a', { 'class': 'secondary-link', href: p.kaynak, target: '_blank', rel: 'noopener noreferrer' }, 'Kaynak kodu (GitHub)', h('span', { 'class': 'gizli' }, ': ' + p.ad + ', yeni sekmede açılır')))));
  t.focus();

  if (!db) { G.appendChild(h('p', 0, 'Yorumlar şu an yüklenemedi.')); return; }
  await oturum();
  await adminleriYukle(db);

  /* Beğeni / beğenmeme */
  var say = { b: 0, d: 0 }, oy = 0;
  var o = await ozetler();
  if (o[id]) { say.b = Number(o[id].begeni) || 0; say.d = Number(o[id].begenmeme) || 0; }
  if (S.u) {
    var g = await db.from('program_oylari').select('oy').eq('program_id', id).eq('kullanici_id', S.u.id).maybeSingle();
    if (g.data) oy = g.data.oy;
  }
  var bb = h('button', { type: 'button', 'class': 'btn alt', 'aria-pressed': 'false' });
  var bd = h('button', { type: 'button', 'class': 'btn alt', 'aria-pressed': 'false' });
  function yaz() {
    bb.textContent = 'Beğen (' + say.b + ')'; bb.setAttribute('aria-pressed', oy === 1 ? 'true' : 'false');
    bd.textContent = 'Beğenme (' + say.d + ')'; bd.setAttribute('aria-pressed', oy === -1 ? 'true' : 'false');
  }
  yaz();
  async function oyVer(v) {
    if (!S.u) { duyur('Oy vermek için giriş yapmalısın.', true); return; }
    if (MESGUL) return; MESGUL = true;
    var onceki = oy, q;
    if (onceki === v) q = db.from('program_oylari').delete().eq('program_id', id).eq('kullanici_id', S.u.id);
    else q = db.from('program_oylari').upsert({ program_id: id, oy: v }, { onConflict: 'program_id,kullanici_id' });
    var e = (await q).error; MESGUL = false;
    if (e) { duyur(hm(e), true); return; }
    if (onceki === 1) say.b--; if (onceki === -1) say.d--;
    oy = onceki === v ? 0 : v;
    if (oy === 1) say.b++; if (oy === -1) say.d++;
    yaz();
    duyur(oy === 0 ? 'Oyun geri alındı.' : oy === 1 ? 'Beğendin.' : 'Beğenmedin.');
  }
  bb.onclick = function () { oyVer(1); };
  bd.onclick = function () { oyVer(-1); };
  G.appendChild(h('h2', 0, 'Değerlendirme'));
  G.appendChild(h('div', { 'class': 'link-group' }, bb, bd));

  /* Yorumlar */
  G.appendChild(h('h2', 0, 'Yorumlar'));
  var cl = h('div'); G.appendChild(cl);
  function yy(c) {
    var ad = (c.forum_profiller && c.forum_profiller.kullanici_adi) || 'Üye';
    var ic = h('div', { 'class': 'yorum-icerik' }, h('p', { 'class': 'meta' }, ad, ' ', rozet(c.yazar_id), ', ' + tarih(c.olusturma)), h('p', { 'class': 'aciklama' }, c.metin));
    var a = h('article', { 'class': 'yorum' }, h('span', { 'class': 'avatar', 'aria-hidden': 'true' }, ad.charAt(0).toUpperCase()), ic);
    if (S.u && c.yazar_id === S.u.id) {
      var sb = h('button', { type: 'button', 'class': 'btn alt' }, 'Yorumu sil');
      sb.onclick = async function () {
        if (!confirm('Bu yorumu silmek istediğinden emin misin?')) return;
        var e = (await db.from('program_yorumlari').delete().eq('id', c.id)).error;
        if (e) { duyur(hm(e), true); return; }
        a.remove(); duyur('Yorum silindi.');
        if (!cl.children.length) cl.appendChild(h('p', { id: 'bos' }, 'Henüz yorum yok.'));
      };
      ic.appendChild(sb);
    }
    return a;
  }
  var y = await db.from('program_yorumlari').select('id,yazar_id,metin,olusturma,forum_profiller(kullanici_adi)').eq('program_id', id).order('olusturma');
  var yl = y.data || [];
  if (y.error) cl.appendChild(h('p', 0, 'Yorumlar yüklenemedi.'));
  else if (!yl.length) cl.appendChild(h('p', { id: 'bos' }, 'Henüz yorum yok.'));
  yl.forEach(function (c) { cl.appendChild(yy(c)); });

  if (!S.u) {
    G.appendChild(h('p', 0, 'Yorum yazmak ve oy vermek için ', h('a', { href: 'oyun-forumu.html?don=' + encodeURIComponent('program.html?id=' + id) + '#/giris' }, 'giriş yap'), ' ya da ', h('a', { href: 'oyun-forumu.html?don=' + encodeURIComponent('program.html?id=' + id) + '#/kayit' }, 'hesap aç'), '. Forum hesabı burada da geçerli.'));
  } else {
    var ta = h('textarea', { id: 'yorum', rows: '4', required: '', minlength: '2', maxlength: '1500' });
    var f = h('form', 0, h('div', { 'class': 'form-row' }, h('label', { 'for': 'yorum' }, 'Yorumun'), ta),
      h('button', { type: 'submit', 'class': 'btn' }, 'Yorumu gönder'));
    f.onsubmit = async function (e) {
      e.preventDefault();
      if (MESGUL) return; MESGUL = true;
      var m = ta.value.trim();
      var r = await db.from('program_yorumlari').insert({ program_id: id, metin: m }).select('id,yazar_id,metin,olusturma').single();
      MESGUL = false;
      if (r.error) { duyur(hm(r.error), true); return; }
      var bos = $('bos'); if (bos) bos.remove();
      var c = r.data; c.forum_profiller = { kullanici_adi: S.ad };
      cl.appendChild(yy(c));
      ta.value = ''; ta.focus(); duyur('Yorumun eklendi.');
    };
    G.appendChild(f);
  }
}

if (mod === 'detay') detay(); else liste();
})();
