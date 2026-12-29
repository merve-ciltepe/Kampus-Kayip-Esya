const ilan = require("../models/ilan");
const duyuru = require("../models/duyuru");
const kategori = require("../models/kategori");

const SABIT_SAYFALAR = [
    { adres: "/", baslik: "Ana Sayfa" },
    { adres: "/ilanlar", baslik: "İlanlar" },
    { adres: "/duyurular", baslik: "Duyurular" },
    { adres: "/galeri", baslik: "Galeri" },
    { adres: "/site-haritasi", baslik: "Site Haritası" },
    { adres: "/cerez-politikasi", baslik: "Çerez Politikası" }
];

function siteAdresi() {
    let adres = process.env.SITE_URL || "http://localhost:3000";
    if (adres.endsWith("/")) {
        adres = adres.slice(0, -1);
    }
    return adres;
}

async function siteHaritasiVerisi() {
    const kategoriKayitlari = await kategori.findAll({
        attributes: ["ad", "slug"],
        order: [["ad", "ASC"]],
        raw: true
    });

    const ilanKayitlari = await ilan.findAll({
        where: { onaylandi: true },
        attributes: ["baslik", "slug", "tur", "tarih", "updatedAt"],
        order: [["tarih", "DESC"], ["id", "DESC"]],
        raw: true
    });

    const duyuruKayitlari = await duyuru.findAll({
        where: { aktif: true },
        attributes: ["baslik", "slug", "tarih", "updatedAt"],
        order: [["tarih", "DESC"], ["id", "DESC"]],
        raw: true
    });

    return {
        sayfalar: SABIT_SAYFALAR.map((s) => ({ adres: s.adres, baslik: s.baslik, guncelleme: null })),
        kategoriler: kategoriKayitlari.map((k) => ({
            adres: "/ilanlar?kategori=" + k.slug,
            baslik: k.ad,
            guncelleme: null
        })),
        ilanlar: ilanKayitlari.map((i) => ({
            adres: "/ilan/" + i.slug,
            baslik: i.baslik,
            tur: i.tur,
            tarih: i.tarih,
            guncelleme: i.updatedAt
        })),
        duyurular: duyuruKayitlari.map((d) => ({
            adres: "/duyuru/" + d.slug,
            baslik: d.baslik,
            tarih: d.tarih,
            guncelleme: d.updatedAt
        }))
    };
}

module.exports = { siteHaritasiVerisi, siteAdresi };
