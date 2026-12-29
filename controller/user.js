const { Op } = require("sequelize");

const kategori = require("../models/kategori");
const konum = require("../models/konum");
const kullanici = require("../models/kullanici");
const ilan = require("../models/ilan");
const ilanFotograf = require("../models/ilan-fotograf");
const soru = require("../models/soru");
const duyuru = require("../models/duyuru");
const galeri = require("../models/galeri");
const rol = require("../models/rol");

const yardimci = require("../helpers/veri-yardimci");
const { benzersizSlug } = require("../helpers/slugfield");
const { yuklenenleriSil } = require("../helpers/resim-yukle");
const ilanYardimci = require("../helpers/ilan-yardimci");
const { dogrulamaMesajlari, mesajlaYonlendir, profilDonusAdresi } = require("../helpers/form-yardimci");
const sayfalama = require("../helpers/sayfalama");
const { yoneticiMi } = require("../helpers/yetki");
const talep = require("../models/talep");
const {
    talepEngeli,
    sahibiBulunanlariIsaretle,
    talepSurecindekiIlanIdleri,
    talepSurecindeMi,
    TALEP_SURECI_MESAJI
} = require("../helpers/talep-yardimci");

const ILAN_SAYFA_BASINA = 12;
const DUYURU_SAYFA_BASINA = 6;
const GALERI_SAYFA_BASINA = 12;
const GALERI_SLIDER_SAYISI = 10;


const ilanIliskileri = [
    { model: kategori },
    { model: konum },
    { model: kullanici, attributes: ["adSoyad"] },
    { model: ilanFotograf, as: "fotograflar" }
];

exports.anaSayfa = async (req, res, next) => {
    try {
        const sonIlanlar = await ilan.findAll({
            where: { onaylandi: true },
            attributes: { exclude: ["gizliDetay"] },
            include: ilanIliskileri,
            order: [["tarih", "DESC"]],
            limit: 8
        });

        const sonDuyurular = await duyuru.findAll({
            where: { aktif: true },
            order: [["tarih", "DESC"], ["id", "DESC"]],
            limit: 3,
            raw: true
        });
        sonDuyurular.forEach((d) => {
            d.ozet = yardimci.duyuruOzet(d.icerik);
        });

        const teslimSayisi = await ilan.count({
            where: { durum: "Teslim Edildi" }
        });

        await sahibiBulunanlariIsaretle(sonIlanlar);

        const galeriResimleri = await galeri.findAll({
            order: [["tarih", "DESC"], ["id", "DESC"]],
            limit: 6,
            raw: true
        });

        res.render("user/index", {
            title: "Ana Sayfa",
            ilanlar: sonIlanlar,
            duyurular: sonDuyurular,
            teslimSayisi: teslimSayisi,
            galeriResimleri: galeriResimleri,
            galeriKutuphaneleri: galeriResimleri.length > 0
        });
    } catch (err) {
        return next(err);
    }
};

exports.ilanlar = async (req, res, next) => {
    try {
        const secilenler = {
            q: String(req.query.q || "").trim(),
            tur: String(req.query.tur || ""),
            kategori: String(req.query.kategori || ""),
            konum: String(req.query.konum || "")
        };

        const kosullar = { onaylandi: true };

       
        if (secilenler.q !== "") {
            kosullar[Op.or] = [
                { baslik: { [Op.like]: "%" + secilenler.q + "%" } },
                { aciklama: { [Op.like]: "%" + secilenler.q + "%" } }
            ];
        }

        if (secilenler.tur !== "") {
            kosullar.tur = secilenler.tur;
        }

        if (secilenler.kategori !== "") {
            const secilenKategori = await kategori.findOne({
                where: { slug: secilenler.kategori },
                raw: true
            });
            kosullar.kategoriId = secilenKategori ? secilenKategori.id : -1;
        }

        if (secilenler.konum !== "") {
            const secilenKonum = await konum.findOne({
                where: { slug: secilenler.konum },
                raw: true
            });
            kosullar.konumId = secilenKonum ? secilenKonum.id : -1;
        }

        const sayfa = sayfalama.sayfaNumarasi(req.query);

       
        const sonuc = await ilan.findAndCountAll({
            where: kosullar,
            attributes: { exclude: ["gizliDetay"] },
            include: ilanIliskileri,
            order: [["tarih", "DESC"], ["id", "DESC"]],
            limit: ILAN_SAYFA_BASINA,
            offset: sayfalama.offsetHesapla(sayfa, ILAN_SAYFA_BASINA),
            distinct: true
        });

        const sayfaBilgisi = sayfalama.sayfalamaBilgisi(sayfa, sonuc.count, ILAN_SAYFA_BASINA, "/ilanlar", secilenler);

        if (sayfaBilgisi.toplamSayfa > 0 && sayfa > sayfaBilgisi.toplamSayfa) {
            return res.redirect(sayfalama.sayfaAdresi("/ilanlar", secilenler, sayfaBilgisi.toplamSayfa));
        }

        const kategoriler = await kategori.findAll({ raw: true });
        const konumlar = await konum.findAll({ raw: true });

        await sahibiBulunanlariIsaretle(sonuc.rows);

        res.render("user/ilanlar", {
            title: "İlanlar",
            ilanlar: sonuc.rows,
            toplamIlan: sonuc.count,
            sayfalama: sayfaBilgisi,
            kategoriler: kategoriler,
            konumlar: konumlar,
            secilenler: secilenler
        });
    } catch (err) {
        return next(err);
    }
};

function soruEngeli(secilenIlan, req) {
    if (secilenIlan.durum === "Teslim Edildi") {
        return "Bu eşya sahibine teslim edildiği için yeni soru sorulamaz.";
    }
    if (!req.kullanici) {
        return "Soru sormak için giriş yapmalısınız.";
    }
    if (yoneticiMi(req)) {
        return "Güvenlik ofisi hesapları soru sormaz.";
    }
    if (secilenIlan.kullaniciId === req.session.kullaniciId) {
        return "Kendi ilanınıza soru soramazsınız.";
    }
    return null;
}

exports.ilanDetay = async (req, res, next) => {
    try {
        const secilenIlan = await ilan.findOne({
            where: { slug: req.params.slug },
            attributes: { exclude: ["gizliDetay"] },
            include: ilanIliskileri
        });

        if (!secilenIlan) {
            return res.status(404).render("error/404", { title: "İlan Bulunamadı" });
        }

        const ilanSahibiMi = secilenIlan.kullaniciId === req.session.kullaniciId;
        const personelMi = yoneticiMi(req);

        if (!secilenIlan.onaylandi && !ilanSahibiMi && !personelMi) {
            return res.status(404).render("error/404", { title: "İlan Bulunamadı" });
        }

        const sorular = await soru.findAll({
            where: { ilanId: secilenIlan.id },
            include: [{ model: kullanici, attributes: ["adSoyad"] }],
            order: [["tarih", "ASC"], ["id", "ASC"]]
        });

        const benzerIlanlar = await ilan.findAll({
            where: {
                onaylandi: true,
                kategoriId: secilenIlan.kategoriId,
                id: { [Op.ne]: secilenIlan.id }
            },
            attributes: { exclude: ["gizliDetay"] },
            include: ilanIliskileri,
            order: [["tarih", "DESC"]],
            limit: 4
        });

        const talepKutusuGoster = secilenIlan.onaylandi
            && secilenIlan.tur === "Bulundu"
            && secilenIlan.durum === "Aktif"
            && !ilanSahibiMi
            && !personelMi;

        let talepDurumu = null;
        if (talepKutusuGoster) {
            talepDurumu = await talepEngeli(secilenIlan, req);
        }

        await sahibiBulunanlariIsaretle(benzerIlanlar.concat([secilenIlan]));

        res.render("user/ilan-detay", {
            title: secilenIlan.baslik,
            ilan: secilenIlan,
            sorular: sorular,
            benzerIlanlar: benzerIlanlar,
            talepKutusuGoster: talepKutusuGoster,
            talepDurumu: talepDurumu,
            onayBekliyor: !secilenIlan.onaylandi,
            soruEngeli: soruEngeli(secilenIlan, req),
            ilanSahibiMi: ilanSahibiMi
        });
    } catch (err) {
        return next(err);
    }
};

async function kendiIlanlari(kullaniciId) {
    const ilanlar = await ilan.findAll({
        where: { kullaniciId: kullaniciId },
        include: [{ model: kategori }, { model: konum }],
        order: [["tarih", "DESC"]]
    });

    await sahibiBulunanlariIsaretle(ilanlar);
    const surectekiIdler = await talepSurecindekiIlanIdleri(ilanlar.map((i) => i.id));
    ilanlar.forEach((i) => {
        i.talepSureci = surectekiIdler.includes(i.id);
    });
    return ilanlar;
}

async function kendiTalepleri(kullaniciId, res) {
    const talepler = await talep.findAll({
        where: { kullaniciId: kullaniciId },
        include: [{ model: ilan, attributes: ["baslik", "slug", "onaylandi", "durum"] }],
        order: [["createdAt", "DESC"]]
    });

    await talep.update(
        { sonucGoruldu: true },
        { where: { kullaniciId: kullaniciId, durum: { [Op.ne]: "Beklemede" }, sonucGoruldu: false } }
    );
    return talepler;
}

exports.profil = async (req, res, next) => {
    try {
        const kullaniciId = req.kullanici.id;

        const bilgiler = await kullanici.findByPk(kullaniciId, {
            attributes: { exclude: ["sifre"] },
            include: { model: rol, attributes: ["ad"] }
        });

        const sorular = await soru.findAll({
            where: { kullaniciId: kullaniciId },
            include: [{ model: ilan, attributes: ["baslik", "slug", "onaylandi"] }],
            order: [["tarih", "DESC"], ["id", "DESC"]]
        });

        const gelenSorular = await soru.findAll({
            where: { cevap: null },
            include: [
                { model: ilan, where: { kullaniciId: kullaniciId }, attributes: ["baslik", "slug"] },
                { model: kullanici, attributes: ["adSoyad"] }
            ],
            order: [["tarih", "ASC"], ["id", "ASC"]]
        });

        res.render("user/profil", {
            title: "Profilim",
            bilgiler: bilgiler,
            ilanlar: await kendiIlanlari(kullaniciId),
            sorular: sorular,
            gelenSorular: gelenSorular,
            talepler: await kendiTalepleri(kullaniciId, res)
        });
    } catch (err) {
        return next(err);
    }
};

exports.ilanlarim = async (req, res, next) => {
    try {
        res.render("user/ilanlarim", {
            title: "İlanlarım",
            ilanlar: await kendiIlanlari(req.kullanici.id)
        });
    } catch (err) {
        return next(err);
    }
};

exports.taleplerim = async (req, res, next) => {
    try {
        res.render("user/taleplerim", {
            title: "Taleplerim",
            talepler: await kendiTalepleri(req.kullanici.id, res)
        });
    } catch (err) {
        return next(err);
    }
};

async function ekleFormunuGoster(res, values, hatalar) {
    const secenekler = await ilanYardimci.secenekleriGetir();
    res.render("user/ilan-ekle", {
        title: "İlan Ekle",
        kategoriler: secenekler.kategoriler,
        konumlar: secenekler.konumlar,
        values: values,
        hatalar: hatalar
    });
}

exports.ilanEkle = async (req, res, next) => {
    try {
        await ekleFormunuGoster(res, ilanYardimci.formuOku({}), []);
    } catch (err) {
        return next(err);
    }
};

exports.ilanEkleKaydet = async (req, res, next) => {
    const values = ilanYardimci.formuOku(req.body);
    try {
        const hatalar = await ilanYardimci.formuKontrolEt(values, req, 0);
        if (hatalar.length > 0) {
            yuklenenleriSil(req.files);
            return await ekleFormunuGoster(res, values, hatalar);
        }

        const alanlar = ilanYardimci.ilanAlanlari(values);
        alanlar.slug = await benzersizSlug(ilan, values.baslik);
        alanlar.durum = "Aktif";
        alanlar.onaylandi = false;
        alanlar.kullaniciId = req.session.kullaniciId;

        const yeniIlan = await ilan.create(alanlar);

        await ilanYardimci.fotograflariEkle(yeniIlan.id, req.files);

        mesajlaYonlendir(req, res, next,
            "İlanınız alındı. Güvenlik ofisi onayladıktan sonra yayınlanacak.", "success", "/profil/ilanlarim");
    } catch (err) {
        yuklenenleriSil(req.files);
        const mesajlar = dogrulamaMesajlari(err);
        if (mesajlar) {
            try {
                return await ekleFormunuGoster(res, values, mesajlar);
            } catch (err2) {
                return next(err2);
            }
        }
        return next(err);
    }
};

function ilanErisimEngeli(req, res, kayit) {
    if (!kayit) {
        yuklenenleriSil(req.files);
        res.status(404).render("error/404", { title: "İlan Bulunamadı" });
        return true;
    }
    if (kayit.kullaniciId !== req.session.kullaniciId) {
        yuklenenleriSil(req.files);
        res.status(403).render("error/403", {
            title: "Yetkiniz Yok",
            aciklama: "Sadece kendi ilanlarınızı düzenleyip silebilirsiniz."
        });
        return true;
    }
    return false;
}

async function duzenleFormunuGoster(res, kayit, values, hatalar, silinecekIdler) {
    const secenekler = await ilanYardimci.secenekleriGetir();
    res.render("user/ilan-duzenle", {
        title: "İlanı Düzenle",
        ilanId: kayit.id,
        fotograflar: kayit.fotograflar,
        kategoriler: secenekler.kategoriler,
        konumlar: secenekler.konumlar,
        values: values,
        hatalar: hatalar,
        silinecekIdler: silinecekIdler
    });
}

exports.ilanDuzenle = async (req, res, next) => {
    try {
        const kayit = await ilanYardimci.ilanVeFotograflari(req.params.id);
        if (ilanErisimEngeli(req, res, kayit)) {
            return;
        }
        if (kayit.durum === "Teslim Edildi") {
            return mesajlaYonlendir(req, res, next,
                "Teslim edilmiş ilanlar düzenlenemez.", "warning", "/profil/ilanlarim");
        }
        if (await talepSurecindeMi(kayit.id)) {
            return mesajlaYonlendir(req, res, next, TALEP_SURECI_MESAJI, "warning", "/profil/ilanlarim");
        }
        const values = ilanYardimci.formuOku({
            tur: kayit.tur,
            baslik: kayit.baslik,
            kategoriId: kayit.kategoriId,
            konumId: kayit.konumId,
            tarih: kayit.tarih,
            aciklama: kayit.aciklama,
            gizliDetay: kayit.gizliDetay
        });
        await duzenleFormunuGoster(res, kayit, values, [], []);
    } catch (err) {
        return next(err);
    }
};

exports.ilanGuncelle = async (req, res, next) => {
    const values = ilanYardimci.formuOku(req.body);
    const silinecekIdler = ilanYardimci.silinecekFotografIdleri(req.body);
    let kayit = null;
    try {
        kayit = await ilanYardimci.ilanVeFotograflari(req.params.id);
        if (ilanErisimEngeli(req, res, kayit)) {
            return;
        }
        if (kayit.durum === "Teslim Edildi") {
            yuklenenleriSil(req.files);
            return mesajlaYonlendir(req, res, next,
                "Teslim edilmiş ilanlar düzenlenemez.", "warning", "/profil/ilanlarim");
        }
        if (await talepSurecindeMi(kayit.id)) {
            yuklenenleriSil(req.files);
            return mesajlaYonlendir(req, res, next, TALEP_SURECI_MESAJI, "warning", "/profil/ilanlarim");
        }

        const silinecekler = kayit.fotograflar.filter((foto) => silinecekIdler.includes(foto.id));
        const kalanSayisi = kayit.fotograflar.length - silinecekler.length;

        const hatalar = await ilanYardimci.formuKontrolEt(values, req, kalanSayisi);
        if (hatalar.length > 0) {
            yuklenenleriSil(req.files);
            return await duzenleFormunuGoster(res, kayit, values, hatalar, silinecekIdler);
        }

        if (values.baslik !== kayit.baslik) {
            kayit.slug = await benzersizSlug(ilan, values.baslik, kayit.id);
        }
        kayit.set(ilanYardimci.ilanAlanlari(values));
        kayit.onaylandi = false;

        await kayit.save();

        await ilanYardimci.fotograflariSil(silinecekler);
        await ilanYardimci.fotograflariEkle(kayit.id, req.files);

        mesajlaYonlendir(req, res, next,
            "İlanınız güncellendi. Değişiklikler güvenlik ofisi tekrar onaylayana kadar yayından kaldırıldı.",
            "info", "/profil/ilanlarim");
    } catch (err) {
        yuklenenleriSil(req.files);
        const mesajlar = dogrulamaMesajlari(err);
        if (mesajlar && kayit) {
            try {
                return await duzenleFormunuGoster(res, kayit, values, mesajlar, silinecekIdler);
            } catch (err2) {
                return next(err2);
            }
        }
        return next(err);
    }
};

exports.ilanSil = async (req, res, next) => {
    try {
        const kayit = await ilan.findByPk(req.params.id);
        if (ilanErisimEngeli(req, res, kayit)) {
            return;
        }
        const adres = profilDonusAdresi(req, "/profil/ilanlarim");
        if (kayit.durum === "Teslim Edildi") {
            return mesajlaYonlendir(req, res, next,
                "Teslim edilmiş ilanlar silinemez. Gerekirse güvenlik ofisiyle iletişime geçin.", "warning", adres);
        }
        if (await talepSurecindeMi(kayit.id)) {
            return mesajlaYonlendir(req, res, next, TALEP_SURECI_MESAJI, "warning", adres);
        }
        await ilanYardimci.ilaniSil(kayit);
        mesajlaYonlendir(req, res, next,
            "\"" + kayit.baslik + "\" ilanı silindi.", "success", adres);
    } catch (err) {
        return next(err);
    }
};

exports.duyurular = async (req, res, next) => {
    try {
        const sayfa = sayfalama.sayfaNumarasi(req.query);

        const sonuc = await duyuru.findAndCountAll({
            where: { aktif: true },
            order: [["tarih", "DESC"], ["id", "DESC"]],
            limit: DUYURU_SAYFA_BASINA,
            offset: sayfalama.offsetHesapla(sayfa, DUYURU_SAYFA_BASINA),
            raw: true
        });

        const sayfaBilgisi = sayfalama.sayfalamaBilgisi(sayfa, sonuc.count, DUYURU_SAYFA_BASINA, "/duyurular", {});
        if (sayfaBilgisi.toplamSayfa > 0 && sayfa > sayfaBilgisi.toplamSayfa) {
            return res.redirect(sayfalama.sayfaAdresi("/duyurular", {}, sayfaBilgisi.toplamSayfa));
        }

        sonuc.rows.forEach((d) => {
            d.ozet = yardimci.duyuruOzet(d.icerik);
        });

        res.render("user/duyurular", {
            title: "Duyurular",
            duyurular: sonuc.rows,
            sayfalama: sayfaBilgisi
        });
    } catch (err) {
        return next(err);
    }
};

exports.duyuruDetay = async (req, res, next) => {
    try {
        const secilenDuyuru = await duyuru.findOne({
            where: { slug: req.params.slug, aktif: true },
            raw: true
        });

        if (!secilenDuyuru) {
            return res.status(404).render("error/404", { title: "Duyuru Bulunamadı" });
        }

        const digerDuyurular = await duyuru.findAll({
            where: { aktif: true, id: { [Op.ne]: secilenDuyuru.id } },
            attributes: ["id", "baslik", "slug", "tarih"],
            order: [["tarih", "DESC"], ["id", "DESC"]],
            limit: 5,
            raw: true
        });

        res.render("user/duyuru-detay", {
            title: secilenDuyuru.baslik,
            duyuru: secilenDuyuru,
            digerDuyurular: digerDuyurular
        });
    } catch (err) {
        return next(err);
    }
};

exports.galeri = async (req, res, next) => {
    try {
        const sayfa = sayfalama.sayfaNumarasi(req.query);

        const sonuc = await galeri.findAndCountAll({
            order: [["tarih", "DESC"], ["id", "DESC"]],
            limit: GALERI_SAYFA_BASINA,
            offset: sayfalama.offsetHesapla(sayfa, GALERI_SAYFA_BASINA),
            raw: true
        });

        const sayfaBilgisi = sayfalama.sayfalamaBilgisi(sayfa, sonuc.count, GALERI_SAYFA_BASINA, "/galeri", {});
        if (sayfaBilgisi.toplamSayfa > 0 && sayfa > sayfaBilgisi.toplamSayfa) {
            return res.redirect(sayfalama.sayfaAdresi("/galeri", {}, sayfaBilgisi.toplamSayfa));
        }

        const sliderResimleri = await galeri.findAll({
            order: [["tarih", "DESC"], ["id", "DESC"]],
            limit: GALERI_SLIDER_SAYISI,
            raw: true
        });

        res.render("user/galeri", {
            title: "Galeri",
            resimler: sonuc.rows,
            sliderResimleri: sliderResimleri,
            sayfalama: sayfaBilgisi,
            galeriKutuphaneleri: true
        });
    } catch (err) {
        return next(err);
    }
};

function formHatasiylaDon(req, res, next, alan, metin, mesajlar, adres) {
    req.session.eskiForm = { alan: alan, metin: metin };
    mesajlaYonlendir(req, res, next, mesajlar.join(" "), "danger", adres);
}

async function soruVeIlani(id) {
    return await soru.findByPk(id, {
        include: [{ model: ilan, attributes: ["id", "slug", "kullaniciId"] }]
    });
}

exports.soruSor = async (req, res, next) => {
    const metin = String((req.body && req.body.soru) || "").trim();
    const adres = "/ilan/" + req.params.slug + "#sorular";
    try {
        const secilenIlan = await ilan.findOne({
            where: { slug: req.params.slug },
            attributes: ["id", "slug", "durum", "onaylandi", "kullaniciId"]
        });

        if (!secilenIlan || !secilenIlan.onaylandi) {
            return res.status(404).render("error/404", { title: "İlan Bulunamadı" });
        }

        const engel = soruEngeli(secilenIlan, req);
        if (engel) {
            return mesajlaYonlendir(req, res, next, engel, "warning", adres);
        }

        await soru.create({
            soru: metin,
            tarih: yardimci.bugunTarihi(),
            ilanId: secilenIlan.id,
            kullaniciId: req.session.kullaniciId
        });

        mesajlaYonlendir(req, res, next,
            "Sorunuz gönderildi. İlanın sahibi cevapladığında burada görünecek.", "success", adres);
    } catch (err) {
        const mesajlar = dogrulamaMesajlari(err);
        if (mesajlar) {
            return formHatasiylaDon(req, res, next, "soru", metin, mesajlar, adres);
        }
        return next(err);
    }
};

exports.cevapVer = async (req, res, next) => {
    const metin = String((req.body && req.body.cevap) || "").trim();
    let kayit = null;
    try {
        kayit = await soruVeIlani(req.params.id);
        if (!kayit) {
            return res.status(404).render("error/404", { title: "Soru Bulunamadı" });
        }
        if (kayit.ilan.kullaniciId !== req.session.kullaniciId) {
            return res.status(403).render("error/403", {
                title: "Yetkiniz Yok",
                aciklama: "Soruları sadece ilanın sahibi cevaplayabilir."
            });
        }

        const ilkCevapMi = !kayit.cevap;
        kayit.cevap = metin;
        await kayit.save();

        mesajlaYonlendir(req, res, next,
            ilkCevapMi ? "Cevabınız yayınlandı." : "Cevabınız güncellendi.", "success",
            "/ilan/" + kayit.ilan.slug + "#soru-" + kayit.id);
    } catch (err) {
        const mesajlar = dogrulamaMesajlari(err);
        if (mesajlar && kayit) {
            return formHatasiylaDon(req, res, next, "cevap-" + kayit.id, metin, mesajlar,
                "/ilan/" + kayit.ilan.slug + "#soru-" + kayit.id);
        }
        return next(err);
    }
};

exports.soruSil = async (req, res, next) => {
    try {
        const kayit = await soruVeIlani(req.params.id);
        if (!kayit) {
            return res.status(404).render("error/404", { title: "Soru Bulunamadı" });
        }
        if (kayit.kullaniciId !== req.session.kullaniciId) {
            return res.status(403).render("error/403", {
                title: "Yetkiniz Yok",
                aciklama: "Sadece kendi sorularınızı silebilirsiniz."
            });
        }
        const adres = profilDonusAdresi(req, "/ilan/" + kayit.ilan.slug + "#sorular");
        if (kayit.cevap) {
            return mesajlaYonlendir(req, res, next, "Cevaplanmış sorular silinemez.", "warning", adres);
        }
        await kayit.destroy();
        mesajlaYonlendir(req, res, next, "Sorunuz silindi.", "success", adres);
    } catch (err) {
        return next(err);
    }
};
