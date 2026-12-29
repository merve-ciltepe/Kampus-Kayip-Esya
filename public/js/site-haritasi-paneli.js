const SITEMAP_NS = "http://www.sitemaps.org/schemas/sitemap/0.9";
const SITE_NS = "urn:kampus-kayip-esya:sitemap";

const BOLUMLER = [
    { ad: "Sayfalar", ikon: "bi-signpost" },
    { ad: "Kategoriler", ikon: "bi-tags" },
    { ad: "İlanlar", ikon: "bi-search" },
    { ad: "Duyurular", ikon: "bi-megaphone" }
];

const panel = document.getElementById("siteHaritasiPaneli");
const icerik = document.getElementById("siteHaritasiIcerik");
let yuklendi = false;

function etiketYazisi(urlEtiketi, ns, ad) {
    const bulunan = urlEtiketi.getElementsByTagNameNS(ns, ad)[0];
    return bulunan ? bulunan.textContent.trim() : "";
}

function yolKismi(tamAdres) {
    try {
        const adres = new URL(tamAdres);
        return adres.pathname + adres.search;
    } catch (hata) {
        return "/";
    }
}

function mesajGoster(metin, renk) {
    icerik.textContent = "";
    const kutu = document.createElement("div");
    kutu.className = "alert alert-" + renk + " small mb-0";
    kutu.textContent = metin;
    icerik.appendChild(kutu);
}

function bolumlereAyir(xmlBelgesi) {
    const gruplar = {};
    BOLUMLER.forEach((b) => {
        gruplar[b.ad] = [];
    });
    const urlEtiketleri = xmlBelgesi.getElementsByTagNameNS(SITEMAP_NS, "url");
    Array.from(urlEtiketleri).forEach((url) => {
        const loc = etiketYazisi(url, SITEMAP_NS, "loc");
        const bolum = etiketYazisi(url, SITE_NS, "bolum") || "Sayfalar";
        const baslik = etiketYazisi(url, SITE_NS, "baslik") || yolKismi(loc);
        if (!gruplar[bolum]) {
            gruplar[bolum] = [];
        }
        gruplar[bolum].push({ baslik: baslik, yol: yolKismi(loc) });
    });
    return gruplar;
}

function listeyiCiz(gruplar) {
    icerik.textContent = "";
    BOLUMLER.forEach((bolum) => {
        const kayitlar = gruplar[bolum.ad];

        const baslik = document.createElement("h6");
        baslik.className = "fw-bolder mt-3 mb-2";
        const ikon = document.createElement("i");
        ikon.className = bolum.ikon + " me-1";
        const sayi = document.createElement("span");
        sayi.className = "badge bg-secondary ms-1";
        sayi.textContent = kayitlar.length;
        baslik.appendChild(ikon);
        baslik.appendChild(document.createTextNode(bolum.ad));
        baslik.appendChild(sayi);
        icerik.appendChild(baslik);

        if (kayitlar.length === 0) {
            const bos = document.createElement("p");
            bos.className = "small text-muted";
            bos.textContent = "Bu bölümde sayfa yok.";
            icerik.appendChild(bos);
            return;
        }

        const liste = document.createElement("div");
        liste.className = "list-group list-group-flush small";
        kayitlar.forEach((kayit) => {
            const link = document.createElement("a");
            link.className = "list-group-item list-group-item-action py-1";
            link.href = kayit.yol;
            link.textContent = kayit.baslik;
            if (kayit.yol === window.location.pathname + window.location.search) {
                link.classList.add("active");
            }
            liste.appendChild(link);
        });
        icerik.appendChild(liste);
    });
}

async function siteHaritasiniYukle() {
    try {
        const cevap = await fetch("/sitemap.xml");
        if (!cevap.ok) {
            throw new Error("Sunucu " + cevap.status + " kodu döndürdü");
        }
        const metin = await cevap.text();

        const xmlBelgesi = new DOMParser().parseFromString(metin, "application/xml");
        if (xmlBelgesi.getElementsByTagName("parsererror").length > 0) {
            throw new Error("XML ayrıştırılamadı");
        }

        listeyiCiz(bolumlereAyir(xmlBelgesi));
        yuklendi = true;
    } catch (hata) {
        console.error("Site haritası yüklenemedi:", hata);
        mesajGoster("Site haritası şu an yüklenemedi. Lütfen daha sonra tekrar deneyin ya da Site Haritası sayfasına gidin.", "warning");
    }
}

if (panel && icerik) {
    panel.addEventListener("show.bs.offcanvas", () => {
        if (!yuklendi) {
            siteHaritasiniYukle();
        }
    });
}
