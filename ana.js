// Ana sayfa: günün sözü, siteden not, forumdan son oyunlar
(function () {
    var URL_ = 'https://efyscthgstvozcqadjjd.supabase.co';
    var KEY_ = 'sb_publishable_qmnUCRDhPG7HNEN0ZS6Syg_4NpjR7wJ';

    async function sozGoster() {
        var sozEl = document.getElementById("hacker-sozu");
        var kaynakEl = document.getElementById("hacker-kaynagi");
        try {
            var yanit = await fetch("sozler.txt", { cache: "no-store" });
            if (!yanit.ok) throw new Error("Söz dosyası yüklenemedi.");
            var metin = await yanit.text();
            var sozler = metin.trim().split(/\r?\n\s*\r?\n/)
                .map(function (b) { return b.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean); })
                .filter(function (s) { return s.length >= 2; })
                .map(function (s, i) { return { soz: s[0], kaynak: s.slice(1).join(" "), index: i }; });
            if (!sozler.length) throw new Error("Söz bulunamadı.");
            var onceki = null;
            try { onceki = sessionStorage.getItem("sonHackerSozu"); } catch (e) {}
            var uygun = sozler;
            if (uygun.length > 1 && onceki !== null) uygun = uygun.filter(function (s) { return String(s.index) !== onceki; });
            var secilen = uygun[Math.floor(Math.random() * uygun.length)];
            sozEl.textContent = secilen.soz;
            kaynakEl.textContent = "— " + secilen.kaynak;
            try { sessionStorage.setItem("sonHackerSozu", String(secilen.index)); } catch (e) {}
        } catch (hata) {
            sozEl.textContent = "Sözler şu an yüklenemedi.";
            console.error(hata);
        }
    }

    async function notGoster() {
        var alan = document.getElementById("site-notu-mesaji");
        try {
            var mesaj = null;
            if (window.supabase) {
                var r = await window.supabase.createClient(URL_, KEY_).from("site_ayarlari")
                    .select("deger").eq("anahtar", "duyuru").maybeSingle();
                if (!r.error && r.data) mesaj = r.data.deger.trim();
            }
            if (mesaj === null) {
                var yanit = await fetch("mesaj.txt", { cache: "no-store" });
                if (!yanit.ok) throw new Error("Not dosyası yüklenemedi.");
                mesaj = (await yanit.text()).trim();
            }
            alan.style.whiteSpace = "pre-wrap";
            if (!mesaj) throw new Error("Not dosyası boş.");
            alan.textContent = mesaj;
        } catch (hata) {
            alan.textContent = "Şu an gösterilecek bir not yok.";
            console.error(hata);
        }
    }

    async function sonOyunlar() {
        var alan = document.getElementById("son-oyunlar-liste");
        function paragraf(t) { alan.textContent = ""; var p = document.createElement("p"); p.textContent = t; alan.appendChild(p); }
        try {
            if (!window.supabase) throw new Error("Veritabanı yok");
            var db = window.supabase.createClient(URL_, KEY_);
            var r = await db.from("forum_oyun_listesi").select("id,yazar_id,baslik,kategori,kullanici_adi")
                .order("olusturma", { ascending: false }).limit(3);
            if (r.error) throw r.error;
            if (!r.data.length) { paragraf("Henüz paylaşılan oyun yok."); return; }
            await adminleriYukle(db);
            alan.textContent = "";
            var ul = document.createElement("ul");
            ul.className = "oyun-listesi";
            r.data.forEach(function (o) {
                var li = document.createElement("li");
                var kutu = document.createElement("div");
                kutu.className = "oyun-icerik";
                var h3 = document.createElement("h3");
                var a = document.createElement("a");
                a.href = "oyun-forumu.html#/oyun/" + encodeURIComponent(o.id);
                a.textContent = o.baslik;
                h3.appendChild(a);
                var meta = document.createElement("p");
                meta.className = "meta";
                var kat = document.createElement("span");
                kat.className = "kat";
                kat.textContent = o.kategori;
                meta.appendChild(kat);
                meta.appendChild(document.createTextNode("Paylaşan " + o.kullanici_adi + " "));
                var rz = rozet(o.yazar_id);
                if (rz) meta.appendChild(rz);
                kutu.appendChild(h3);
                kutu.appendChild(meta);
                li.appendChild(kutu);
                ul.appendChild(li);
            });
            alan.appendChild(ul);
        } catch (e) {
            console.error(e);
            paragraf("Son oyunlar şu an yüklenemedi.");
        }
    }

    // Giriş yapılmışsa adı ve "Çıkış yap" düğmesini göster
    async function hesapGoster() {
        try {
            if (!window.supabase) return;
            var db = window.supabase.createClient(URL_, KEY_);
            var r = await db.auth.getSession();
            var s = r.data.session;
            if (!s) return;
            var baglar = document.getElementById("giris-linkleri");
            baglar.hidden = true;
            var ad = (s.user.user_metadata || {}).kullanici_adi || "Üye";
            var kutu = document.getElementById("hesap");
            var yazi = document.getElementById("hesap-ad");
            var dugme = document.getElementById("cikis");
            yazi.textContent = "Giriş yapan: " + ad;
            kutu.hidden = false;
            dugme.onclick = async function () {
                await db.auth.signOut();
                dugme.parentNode.hidden = true;
                baglar.hidden = false;
                yazi.textContent = "Çıkış yaptın.";
                yazi.focus();
            };
        } catch (e) { console.error(e); }
    }

    hesapGoster();
    sozGoster(); notGoster(); sonOyunlar();
})();
