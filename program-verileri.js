// Yeni program eklemek için aşağıya bir satır ekle.
//   id     : adres ve oy/yorum kaydı için benzersiz kısa ad (küçük harf, rakam, tire). Sonradan değiştirme.
//   kat    : "program" ya da "eklenti"
//   ad     : görünen ad
//   tur    : sürüm (isteğe bağlı)
//   kisa   : tek cümlelik açıklama
//   ek     : ek not (isteğe bağlı)
//   indir  : indirme bağlantısı, etiket : indirme düğmesindeki yazı
//   kaynak : GitHub bağlantısı
var PROGRAMLAR = [
  { id: "kara-borsa", kat: "program", ad: "Kara Borsa Oyunu", tur: "v6.2",
    kisa: "Karanlık maddeler alıp satarak zenginleşmeye çalıştığın bir ticaret simülasyonu.",
    indir: "https://github.com/MUHAMMED4342/kara_borsa_oyun/releases/latest/download/KaraborsaSimulasyonu.exe", etiket: "Programı indir (.exe)",
    kaynak: "https://github.com/MUHAMMED4342/kara_borsa_oyun" },

  { id: "youtube-indirici-pro", kat: "program", ad: "Youtube İndirici Pro", tur: "v2.0",
    kisa: "YouTube ve diğer video sitelerinden video indirir. Reklamsız, deneme süresi yok.",
    indir: "https://github.com/MUHAMMED4342/youtube_indirici_pro/releases/latest/download/youtube_indirici_pro.setup.exe", etiket: "Programı indir (.exe)",
    kaynak: "https://github.com/MUHAMMED4342/youtube_indirici_pro" },

  { id: "python-manager", kat: "program", ad: "Python Manager",
    kisa: "Python işlerini terminal yerine arayüzden yönetmeni sağlar.",
    ek: "Arayüz şimdilik yalnızca İngilizce.",
    indir: "https://github.com/MUHAMMED4342/PythonManager/releases/latest/download/PythonManager.zip", etiket: "Programı indir (.zip)",
    kaynak: "https://github.com/MUHAMMED4342/PythonManager" },

  { id: "gameroom-ceviri", kat: "program", ad: "QuentinC's Gameroom Türkçe Çeviri Dosyası",
    kisa: "QuentinC's Gameroom için NVDA Türkçe sözlüğünü otomatik etkinleştirir.",
    ek: "Sözlük dosyasını yazan: Kahraman Ören Tepe. Çeviri şu anda Muhammed Ali tarafından sürdürülüyor.",
    indir: "https://github.com/MUHAMMED4342/NVDAplayroom-cevirisi/releases/download/v1.0/playroom_cevirici.exe", etiket: "Programı indir (.exe)",
    kaynak: "https://github.com/MUHAMMED4342/NVDAplayroom-cevirisi" },

  { id: "hizli-ceviri", kat: "eklenti", ad: "Hızlı Metin Çevirici",
    kisa: "NVDA + 0 tuşlarıyla yazı alanındaki metni çevirip aynı alana yazar.",
    indir: "https://github.com/MUHAMMED4342/NVDA_eklentileri/raw/refs/heads/main/hizli_ceviri.nvda-addon", etiket: "Eklentiyi indir (.nvda-addon)",
    kaynak: "https://github.com/MUHAMMED4342/NVDA_eklentileri" },

  { id: "konusma-gecmisi", kat: "eklenti", ad: "Konuşma Geçmişi",
    kisa: "NVDA'nın okuduğu son konuşmaları kaydeder; kısayolla geri dönüp dinleyebilir ya da kopyalayabilirsin.",
    indir: "https://github.com/MUHAMMED4342/NVDA_eklentileri/raw/refs/heads/main/konusma_gecmisi.nvda-addon", etiket: "Eklentiyi indir (.nvda-addon)",
    kaynak: "https://github.com/MUHAMMED4342/NVDA_eklentileri" }
];
