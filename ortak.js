// Ortak: Supabase istemcisi + ziyaretçi sayacı (ana sayfa ve "Site hakkında" sayfasında çalışır)
var SUPABASE_URL = 'https://efyscthgstvozcqadjjd.supabase.co';
var SUPABASE_KEY = 'sb_publishable_qmnUCRDhPG7HNEN0ZS6Syg_4NpjR7wJ';

function veritabani() {
    if (!window.supabase) return null;
    if (!window.ortakDb) window.ortakDb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    return window.ortakDb;
}

(function () {
    function yaz(id, v) {
        var e = document.getElementById(id);
        if (e) e.textContent = v;
    }

    function oturumKimligi() {
        var id = null;
        try { id = sessionStorage.getItem("oturumId"); } catch (e) {}
        if (!id) {
            id = (window.crypto && crypto.randomUUID)
                ? crypto.randomUUID()
                : String(Date.now()) + Math.random().toString(36).slice(2);
            try { sessionStorage.setItem("oturumId", id); } catch (e) {}
        }
        return id;
    }

    function sayilariYaz(veri) {
        yaz("sayac-toplam", veri.toplam);
        yaz("sayac-bugun", veri.bugun);
        yaz("sayac-cevrimici", veri.cevrimici);
    }

    function hepsiniYaz(v) {
        yaz("sayac-toplam", v);
        yaz("sayac-bugun", v);
        yaz("sayac-cevrimici", v);
    }

    async function sayaciBaslat() {
        // Botları ve otomatik tarayıcıları sayma.
        var ua = navigator.userAgent || "";
        var botMu =
            navigator.webdriver === true ||
            /bot|crawl|spider|slurp|headless|preview|lighthouse|vercel|screenshot|monitor|curl|wget|python|node-fetch/i.test(ua) ||
            document.visibilityState === "prerender";
        if (botMu) { hepsiniYaz("-"); return; }

        var db = veritabani();
        if (!db) { hepsiniYaz("alınamadı"); return; }

        async function guncelle(yeni) {
            var sonuc = await db.rpc("ziyaret_kaydet", { p_oturum: oturumKimligi(), p_yeni: yeni });
            if (sonuc.error) throw sonuc.error;
            return sonuc.data;
        }

        var ilkZiyaret = true;
        try { ilkZiyaret = sessionStorage.getItem("ziyaretSayildi") !== "1"; } catch (e) {}

        try {
            var veri = await guncelle(ilkZiyaret);
            sayilariYaz(veri);
            if (ilkZiyaret) {
                try { sessionStorage.setItem("ziyaretSayildi", "1"); } catch (e) {}
                var n = Number(veri.toplam);
                var m = document.getElementById("milestone-message");
                if (m && n >= 10 && n <= 100 && n % 10 === 0) {
                    m.textContent = "Vay, " + n + ". ziyaretçi sensin, tebrikler!";
                    m.hidden = false;
                }
            }
        } catch (hata) {
            console.error("Sayaç hatası:", hata);
            hepsiniYaz("alınamadı");
            return;
        }

        // Çevrimiçi sayısı için dakikada bir sinyal (sayfa görünürken).
        setInterval(async function () {
            if (document.hidden) return;
            try { sayilariYaz(await guncelle(false)); } catch (e) {}
        }, 60000);
    }

    sayaciBaslat();
})();
