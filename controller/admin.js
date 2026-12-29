const { Op } = require("sequelize");
const db = require("../data/db");

const kategori = require("../models/kategori");
const konum = require("../models/konum");
const kullanici = require("../models/kullanici");
const ilan = require("../models/ilan");
const ilanFotograf = require("../models/ilan-fotograf");
const soru = require("../models/soru");
const duyuru = require("../models/duyuru");
const galeri = require("../models/galeri");
const ziyaret = require("../models/ziyaret");
const talep = require("../models/talep");

const { benzersizSlug, adminSlugu } = require("../helpers/slugfield");
const { yuklenenleriSil, dosyaAdresi, dosyayiSil } = require("../helpers/resim-yukle");
const ilanYardimci = require("../helpers/ilan-yardimci");
const { dogrulamaMesajlari, mesajlaYonlendir } = require("../helpers/form-yardimci");
const { bugunTarihi, gunOncesiTarihi, gunBaslangici } = require("../helpers/veri-yardimci");
const { sayilariHesapla, ziyaretAraligiSaat } = require("../middleware/ziyaretci-sayaci");
const { onlineSayilari } = require("../middleware/online-sayaci");

const ilanIliskileri = [
    { model: kategori },
    { model: konum },
    { model: kullanici, attributes: ["adSoyad"] }
];


async function sonYediGun() {
    const gunler = [];
    for (let i = 6; i >= 0; i--) {
        const kosul = { [Op.gte]: gunBaslangici(i) };
        if (i > 0) {
            kosul[Op.lt] = gunBaslangici(i - 1);
        }
        gunler.push({
            tarih: gunOncesiTarihi(i),
            sayi: await ziyaret.count({ where: { ziyaretZamani: kosul } })
        });
    }
    return gunler;
}

exports.dashboard = async (req, res, next) => {
    try {
        const onayBekleyenler = await ilan.findAll({
            where: { onaylandi: false },
            include: ilanIliskileri,
            order: [["tarih", "DESC"]]
        });

        const ozet = {
            toplamIlan: await ilan.count(),
            onayBekleyen: await ilan.count({ where: { onaylandi: false } }),
            aktif: await ilan.count({ where: { durum: "Aktif" } }),
            teslimEdilen: await ilan.count({ where: { durum: "Teslim Edildi" } }),
            kullanici: await kullanici.count(),
            onayBekleyenKullanici: await kullanici.count({ where: { onayli: false } }),
            aktifDuyuru: await duyuru.count({ where: { aktif: true } }),
            galeriResmi: await galeri.count(),
            cevapsizSoru: await soru.count({ where: { cevap: null } }),
            bekleyenTalep: await talep.count({ where: { durum: "Beklemede" } })
        };

        const sonBekleyenTalepler = await talep.findAll({
            where: { durum: "Beklemede" },
            attributes: ["id", "createdAt"],
            include: [
                { model: ilan, attributes: ["baslik", "slug"] },
                { model: kullanici, as: "talepEden", attributes: ["adSoyad"] }
            ],
            order: [["createdAt", "DESC"]],
            limit: 5
        });

        res.render("admin/index", {
            title: "Dashboard",
            ozet: ozet,
            onayBekleyenler: onayBekleyenler,
            sonBekleyenTalepler: sonBekleyenTalepler,
            ziyaretciSayilari: await sayilariHesapla(),
            onlineSayilari: onlineSayilari(),
            sonYediGun: await sonYediGun(),
            ziyaretAraligiSaat: ziyaretAraligiSaat()
        });
    } catch (err) {
        return next(err);
    }
};

exports.ilanlar = async (req, res, next) => {
    try {
        const ilanlar = await ilan.findAll({
            include: ilanIliskileri,
            order: [["tarih", "DESC"]]
        });

        res.render("admin/ilanlar", {
            title: "İlanlar",
            ilanlar: ilanlar
        });
    } catch (err) {
        return next(err);
    }
};


function donusAdresi(req) {
    return req.body && req.body.donus === "/admin" ? "/admin" : "/admin/ilanlar";
}

async function onayiAyarla(req, res, next, yeniDeger) {
    const kayit = await ilan.findByPk(req.params.id);
    if (!kayit) {
        return mesajlaYonlendir(req, res, next, "İlan bulunamadı.", "danger", donusAdresi(req));
    }
    kayit.onaylandi = yeniDeger;
    await kayit.save();
    let metin;
    if (yeniDeger) {
        metin = "\"" + kayit.baslik + "\" onaylandı ve sitede yayında.";
    } else {
        metin = "\"" + kayit.baslik + "\" ilanının onayı kaldırıldı; artık sitede görünmüyor.";
    }
    mesajlaYonlendir(req, res, next, metin, "success", donusAdresi(req));
}

exports.ilanOnayla = async (req, res, next) => {
    try {
        await onayiAyarla(req, res, next, true);
    } catch (err) {
        return next(err);
    }
};

exports.ilanOnayKaldir = async (req, res, next) => {
    try {
        await onayiAyarla(req, res, next, false);
    } catch (err) {
        return next(err);
    }
};

async function duzenleFormunuGoster(res, kayit, values, hatalar, silinecekIdler) {
    const secenekler = await ilanYardimci.secenekleriGetir();
    res.render("admin/ilan-duzenle", {
        title: "İlanı Düzenle",
        ilanId: kayit.id,
        onaylandi: kayit.onaylandi,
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
        if (!kayit) {
            return mesajlaYonlendir(req, res, next, "İlan bulunamadı.", "danger", "/admin/ilanlar");
        }
        const values = ilanYardimci.formuOku({
            tur: kayit.tur,
            baslik: kayit.baslik,
            kategoriId: kayit.kategoriId,
            konumId: kayit.konumId,
            tarih: kayit.tarih,
            aciklama: kayit.aciklama,
            gizliDetay: kayit.gizliDetay,
            durum: kayit.durum,
            slug: kayit.slug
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
        if (!kayit) {
            yuklenenleriSil(req.files);
            return mesajlaYonlendir(req, res, next, "İlan bulunamadı.", "danger", "/admin/ilanlar");
        }

        const silinecekler = kayit.fotograflar.filter((foto) => silinecekIdler.includes(foto.id));
        const kalanSayisi = kayit.fotograflar.length - silinecekler.length;
        const hatalar = await ilanYardimci.formuKontrolEt(values, req, kalanSayisi);

    
        const slugSonucu = await adminSlugu(ilan, values.slug, values.baslik, kayit.id);
        if (slugSonucu.hata) {
            hatalar.push(slugSonucu.hata);
        }

        if (hatalar.length > 0) {
            yuklenenleriSil(req.files);
            return await duzenleFormunuGoster(res, kayit, values, hatalar, silinecekIdler);
        }

        kayit.set(ilanYardimci.ilanAlanlari(values));
        kayit.slug = slugSonucu.slug;
        kayit.durum = values.durum;

        await kayit.save();
        await ilanYardimci.fotograflariSil(silinecekler);
        await ilanYardimci.fotograflariEkle(kayit.id, req.files);

        mesajlaYonlendir(req, res, next,
            "\"" + kayit.baslik + "\" ilanı güncellendi.", "success", "/admin/ilanlar");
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
        if (!kayit) {
            return mesajlaYonlendir(req, res, next, "İlan bulunamadı.", "danger", "/admin/ilanlar");
        }
        await ilanYardimci.ilaniSil(kayit);
        mesajlaYonlendir(req, res, next,
            "\"" + kayit.baslik + "\" ilanı silindi.", "success", "/admin/ilanlar");
    } catch (err) {
        return next(err);
    }
};

const TALEP_FILTRELERI = ["Beklemede", "Onaylandı", "Reddedildi", "hepsi"];

exports.talepler = async (req, res, next) => {
    try {
        let secilenDurum = String(req.query.durum || "Beklemede");
        if (!TALEP_FILTRELERI.includes(secilenDurum)) {
            secilenDurum = "Beklemede";
        }
        const kosul = secilenDurum === "hepsi" ? {} : { durum: secilenDurum };

        const talepler = await talep.findAll({
            where: kosul,
            include: [
                { model: ilan, attributes: ["baslik", "slug"] },
                { model: kullanici, as: "talepEden", attributes: ["adSoyad", "email"] }
            ],
            order: [["createdAt", "DESC"]]
        });

        const sayilar = {
            Beklemede: await talep.count({ where: { durum: "Beklemede" } }),
            Onaylandı: await talep.count({ where: { durum: "Onaylandı" } }),
            Reddedildi: await talep.count({ where: { durum: "Reddedildi" } })
        };
        sayilar.hepsi = sayilar.Beklemede + sayilar.Onaylandı + sayilar.Reddedildi;

        res.render("admin/talepler", {
            title: "Talepler",
            talepler: talepler,
            secilenDurum: secilenDurum,
            filtreler: TALEP_FILTRELERI,
            sayilar: sayilar
        });
    } catch (err) {
        return next(err);
    }
};

exports.talepDetay = async (req, res, next) => {
    try {
     
        const kayit = await talep.findByPk(req.params.id, {
            include: [
                {
                    model: ilan,
                    include: [
                        { model: kategori },
                        { model: konum },
                        { model: kullanici, attributes: ["adSoyad"] },
                        { model: ilanFotograf, as: "fotograflar" }
                    ]
                },
                { model: kullanici, as: "talepEden", attributes: ["id", "adSoyad", "email"] },
                { model: kullanici, as: "inceleyen", attributes: ["adSoyad"] }
            ]
        });
        if (!kayit) {
            return mesajlaYonlendir(req, res, next, "Talep bulunamadı.", "danger", "/admin/talepler");
        }

   
        const oncekiTalepler = await talep.findAll({
            where: { kullaniciId: kayit.kullaniciId, id: { [Op.ne]: kayit.id } },
            include: [{ model: ilan, attributes: ["baslik", "slug"] }],
            order: [["createdAt", "DESC"]]
        });
        const reddedilenler = oncekiTalepler.filter((t) => t.durum === "Reddedildi");

        const digerBekleyen = await talep.count({
            where: { ilanId: kayit.ilanId, durum: "Beklemede", id: { [Op.ne]: kayit.id } }
        });

        res.render("admin/talep-detay", {
            title: "Talep #" + kayit.id,
            talep: kayit,
            oncekiTalepler: oncekiTalepler,
            buIlandaRed: reddedilenler.filter((t) => t.ilanId === kayit.ilanId).length,
            toplamRed: reddedilenler.length,
            digerBekleyen: digerBekleyen
        });
    } catch (err) {
        return next(err);
    }
};

async function bekleyenTalep(req, res, next) {
    const kayit = await talep.findByPk(req.params.id, {
        include: [{ model: ilan, attributes: ["id", "baslik", "durum"] }]
    });
    if (!kayit) {
        mesajlaYonlendir(req, res, next, "Talep bulunamadı.", "danger", "/admin/talepler");
        return null;
    }
    if (kayit.durum !== "Beklemede") {
        mesajlaYonlendir(req, res, next,
            "Bu talep zaten sonuçlanmış (" + kayit.durum + "); tekrar onaylanamaz ya da reddedilemez.",
            "warning", "/admin/talepler/" + kayit.id);
        return null;
    }
    return kayit;
}


exports.talepOnayla = async (req, res, next) => {
    try {
        const kayit = await bekleyenTalep(req, res, next);
        if (!kayit) {
            return;
        }
        const adres = "/admin/talepler/" + kayit.id;
        if (kayit.ilan.durum !== "Aktif") {
            return mesajlaYonlendir(req, res, next,
                "Bu ilan teslim edilmiş; talep onaylanamaz.", "warning", adres);
        }
        const onayliSayisi = await talep.count({ where: { ilanId: kayit.ilanId, durum: "Onaylandı" } });
        if (onayliSayisi > 0) {
            return mesajlaYonlendir(req, res, next,
                "Bu ilanın onaylanmış başka bir talebi var.", "warning", adres);
        }

        const simdi = new Date();
        const adminId = req.session.kullaniciId;
        let otomatikRedSayisi = 0;

        await db.transaction(async (t) => {
            kayit.durum = "Onaylandı";
            kayit.inceleyenId = adminId;
            kayit.incelemeTarihi = simdi;
            kayit.sonucGoruldu = false;
            await kayit.save({ transaction: t });

            const sonuc = await talep.update({
                durum: "Reddedildi",
                redNedeni: "Eşyanın sahibi doğrulandı.",
                inceleyenId: adminId,
                incelemeTarihi: simdi,
                sonucGoruldu: false
            }, {
                where: { ilanId: kayit.ilanId, durum: "Beklemede", id: { [Op.ne]: kayit.id } },
                transaction: t
            });
            otomatikRedSayisi = sonuc[0];
        });

        let metin = "Talep onaylandı. Talep eden kişi eşyayı öğrenci kartıyla teslim alabilir.";
        if (otomatikRedSayisi > 0) {
            metin += " Aynı ilanın beklemedeki " + otomatikRedSayisi + " talebi otomatik reddedildi.";
        }
        mesajlaYonlendir(req, res, next, metin, "success", adres);
    } catch (err) {
        return next(err);
    }
};

exports.talepReddet = async (req, res, next) => {
    const neden = String((req.body && req.body.redNedeni) || "").trim();
    let kayit = null;
    try {
        kayit = await bekleyenTalep(req, res, next);
        if (!kayit) {
            return;
        }
        kayit.durum = "Reddedildi";
        kayit.redNedeni = neden;
        kayit.inceleyenId = req.session.kullaniciId;
        kayit.incelemeTarihi = new Date();
        kayit.sonucGoruldu = false;
        await kayit.save();
        mesajlaYonlendir(req, res, next, "Talep reddedildi.", "success", "/admin/talepler/" + kayit.id);
    } catch (err) {
        const mesajlar = dogrulamaMesajlari(err);
        if (mesajlar && kayit) {
            req.session.eskiForm = { alan: "redNedeni", metin: neden };
            return mesajlaYonlendir(req, res, next, mesajlar.join(" "), "danger", "/admin/talepler/" + kayit.id);
        }
        return next(err);
    }
};


exports.talepTeslim = async (req, res, next) => {
    try {
        const kayit = await talep.findByPk(req.params.id, { include: [{ model: ilan }] });
        if (!kayit) {
            return mesajlaYonlendir(req, res, next, "Talep bulunamadı.", "danger", "/admin/talepler");
        }
        const adres = "/admin/talepler/" + kayit.id;
        if (kayit.durum !== "Onaylandı") {
            return mesajlaYonlendir(req, res, next,
                "Sadece onaylanmış bir talebin eşyası teslim edilebilir.", "warning", adres);
        }
        if (kayit.ilan.durum === "Teslim Edildi") {
            return mesajlaYonlendir(req, res, next, "Bu eşya zaten teslim edilmiş.", "info", adres);
        }
        kayit.ilan.durum = "Teslim Edildi";
        await kayit.ilan.save();
        mesajlaYonlendir(req, res, next,
            "\"" + kayit.ilan.baslik + "\" sahibine teslim edildi olarak işaretlendi.", "success", adres);
    } catch (err) {
        return next(err);
    }
};

exports.duyurular = async (req, res, next) => {
    try {
        const duyurular = await duyuru.findAll({
            order: [["tarih", "DESC"], ["id", "DESC"]],
            raw: true
        });

        res.render("admin/duyurular", {
            title: "Duyurular",
            duyurular: duyurular
        });
    } catch (err) {
        return next(err);
    }
};

function duyuruFormuOku(body) {
    return {
        baslik: String(body.baslik || "").trim(),
        icerik: String(body.icerik || "").trim(),
        aktif: body.aktif === "1",
        slug: String(body.slug || "").trim(),
        kapakKaldir: body.kapakKaldir === "1"
    };
}

function duyuruEkleFormu(res, values, hatalar) {
    res.render("admin/duyuru-ekle", {
        title: "Duyuru Ekle",
        values: values,
        hatalar: hatalar
    });
}

exports.duyuruEkle = async (req, res, next) => {
    try {
        duyuruEkleFormu(res, duyuruFormuOku({ aktif: "1" }), []);
    } catch (err) {
        return next(err);
    }
};

exports.duyuruEkleKaydet = async (req, res, next) => {
    const values = duyuruFormuOku(req.body);
    try {
        if (req.yuklemeHatasi) {
            return duyuruEkleFormu(res, values, [req.yuklemeHatasi]);
        }

        let kapakResmi = null;
        if (req.files.length > 0) {
            kapakResmi = dosyaAdresi("duyurular", req.files[0].filename);
        }

       
        await duyuru.create({
            baslik: values.baslik,
            slug: await benzersizSlug(duyuru, values.baslik),
            icerik: values.icerik,
            kapakResmi: kapakResmi,
            tarih: bugunTarihi(),
            aktif: values.aktif
        });

        mesajlaYonlendir(req, res, next, "\"" + values.baslik + "\" duyurusu eklendi.", "success", "/admin/duyurular");
    } catch (err) {
        yuklenenleriSil(req.files);
        const mesajlar = dogrulamaMesajlari(err);
        if (mesajlar) {
            return duyuruEkleFormu(res, values, mesajlar);
        }
        return next(err);
    }
};

function duyuruDuzenleFormu(res, id, kapakResmi, values, hatalar) {
    res.render("admin/duyuru-duzenle", {
        title: "Duyuruyu Düzenle",
        duyuruId: id,
        kapakResmi: kapakResmi,
        values: values,
        hatalar: hatalar
    });
}

exports.duyuruDuzenle = async (req, res, next) => {
    try {
        const kayit = await duyuru.findByPk(req.params.id);
        if (!kayit) {
            return mesajlaYonlendir(req, res, next, "Duyuru bulunamadı.", "danger", "/admin/duyurular");
        }
        const values = duyuruFormuOku({
            baslik: kayit.baslik,
            icerik: kayit.icerik,
            aktif: kayit.aktif ? "1" : "",
            slug: kayit.slug
        });
        duyuruDuzenleFormu(res, kayit.id, kayit.kapakResmi, values, []);
    } catch (err) {
        return next(err);
    }
};


exports.duyuruGuncelle = async (req, res, next) => {
    const values = duyuruFormuOku(req.body);
    let kayit = null;
    let eskiKapak = null;
    try {
        kayit = await duyuru.findByPk(req.params.id);
        if (!kayit) {
            yuklenenleriSil(req.files);
            return mesajlaYonlendir(req, res, next, "Duyuru bulunamadı.", "danger", "/admin/duyurular");
        }
        eskiKapak = kayit.kapakResmi;

        const hatalar = [];
        if (req.yuklemeHatasi) {
            hatalar.push(req.yuklemeHatasi);
        }
        const slugSonucu = await adminSlugu(duyuru, values.slug, values.baslik, kayit.id);
        if (slugSonucu.hata) {
            hatalar.push(slugSonucu.hata);
        }
        if (hatalar.length > 0) {
            yuklenenleriSil(req.files);
            return duyuruDuzenleFormu(res, kayit.id, eskiKapak, values, hatalar);
        }

        kayit.baslik = values.baslik;
        kayit.slug = slugSonucu.slug;
        kayit.icerik = values.icerik;
        kayit.aktif = values.aktif;
        if (req.files.length > 0) {
            kayit.kapakResmi = dosyaAdresi("duyurular", req.files[0].filename);
        } else if (values.kapakKaldir) {
            kayit.kapakResmi = null;
        }

        await kayit.save();

        if (kayit.kapakResmi !== eskiKapak) {
            dosyayiSil(eskiKapak);
        }

        mesajlaYonlendir(req, res, next, "\"" + kayit.baslik + "\" duyurusu güncellendi.", "success", "/admin/duyurular");
    } catch (err) {
        yuklenenleriSil(req.files);
        const mesajlar = dogrulamaMesajlari(err);
        if (mesajlar && kayit) {
            return duyuruDuzenleFormu(res, kayit.id, eskiKapak, values, mesajlar);
        }
        return next(err);
    }
};

exports.duyuruAktiflik = async (req, res, next) => {
    try {
        const kayit = await duyuru.findByPk(req.params.id);
        if (!kayit) {
            return mesajlaYonlendir(req, res, next, "Duyuru bulunamadı.", "danger", "/admin/duyurular");
        }
        kayit.aktif = Boolean(req.body && req.body.aktif === "1");
        await kayit.save();
        const metin = kayit.aktif
            ? "\"" + kayit.baslik + "\" yayında."
            : "\"" + kayit.baslik + "\" pasif yapıldı; artık sitede görünmüyor.";
        mesajlaYonlendir(req, res, next, metin, "success", "/admin/duyurular");
    } catch (err) {
        return next(err);
    }
};

exports.duyuruSil = async (req, res, next) => {
    try {
        const kayit = await duyuru.findByPk(req.params.id);
        if (!kayit) {
            return mesajlaYonlendir(req, res, next, "Duyuru bulunamadı.", "danger", "/admin/duyurular");
        }
        await kayit.destroy();
        dosyayiSil(kayit.kapakResmi);
        mesajlaYonlendir(req, res, next, "\"" + kayit.baslik + "\" duyurusu silindi.", "success", "/admin/duyurular");
    } catch (err) {
        return next(err);
    }
};

async function galeriSayfasiniGoster(res, baslik, hatalar) {
    const resimler = await galeri.findAll({
        order: [["tarih", "DESC"], ["id", "DESC"]],
        raw: true
    });
    res.render("admin/galeri", {
        title: "Galeri",
        resimler: resimler,
        baslik: baslik,
        hatalar: hatalar
    });
}

exports.galeri = async (req, res, next) => {
    try {
        await galeriSayfasiniGoster(res, "", []);
    } catch (err) {
        return next(err);
    }
};


exports.galeriYukle = async (req, res, next) => {
    const baslik = String(req.body.baslik || "").trim();
    try {
        const hatalar = [];
        if (req.yuklemeHatasi) {
            hatalar.push(req.yuklemeHatasi);
        } else if (req.files.length === 0) {
            hatalar.push("En az bir resim seçin.");
        }
        if (hatalar.length > 0) {
            yuklenenleriSil(req.files);
            return await galeriSayfasiniGoster(res, baslik, hatalar);
        }

        const bugun = bugunTarihi();
        const kayitlar = req.files.map((file, sira) => {
            return {
                baslik: baslik !== "" ? baslik : "Galeri " + (sira + 1),
                resim: dosyaAdresi("galeri", file.filename),
                tarih: bugun
            };
        });

        await galeri.bulkCreate(kayitlar, { validate: true });

        mesajlaYonlendir(req, res, next, kayitlar.length + " resim galeriye eklendi.", "success", "/admin/galeri");
    } catch (err) {
        yuklenenleriSil(req.files);
        const mesajlar = dogrulamaMesajlari(err);
        if (mesajlar) {
            try {
                return await galeriSayfasiniGoster(res, baslik, mesajlar);
            } catch (err2) {
                return next(err2);
            }
        }
        return next(err);
    }
};

exports.galeriBaslik = async (req, res, next) => {
    try {
        const kayit = await galeri.findByPk(req.params.id);
        if (!kayit) {
            return mesajlaYonlendir(req, res, next, "Resim bulunamadı.", "danger", "/admin/galeri");
        }
        kayit.baslik = String((req.body && req.body.baslik) || "").trim();
        await kayit.save();
        mesajlaYonlendir(req, res, next, "Resmin başlığı güncellendi.", "success", "/admin/galeri");
    } catch (err) {
        const mesajlar = dogrulamaMesajlari(err);
        if (mesajlar) {
            return mesajlaYonlendir(req, res, next, mesajlar.join(" "), "danger", "/admin/galeri");
        }
        return next(err);
    }
};

exports.galeriSil = async (req, res, next) => {
    try {
        const kayit = await galeri.findByPk(req.params.id);
        if (!kayit) {
            return mesajlaYonlendir(req, res, next, "Resim bulunamadı.", "danger", "/admin/galeri");
        }
        await kayit.destroy();
        dosyayiSil(kayit.resim);
        mesajlaYonlendir(req, res, next, "\"" + kayit.baslik + "\" resmi silindi.", "success", "/admin/galeri");
    } catch (err) {
        return next(err);
    }
};

exports.sorular = async (req, res, next) => {
    try {
      
        const sorular = await soru.findAll({
            include: [
                { model: ilan, attributes: ["baslik", "slug"] },
                { model: kullanici, attributes: ["adSoyad"] }
            ],
            order: [["tarih", "DESC"], ["id", "DESC"]]
        });

        res.render("admin/sorular", {
            title: "Sorular",
            sorular: sorular
        });
    } catch (err) {
        return next(err);
    }
};

exports.soruSil = async (req, res, next) => {
    try {
        const kayit = await soru.findByPk(req.params.id);
        if (!kayit) {
            return mesajlaYonlendir(req, res, next, "Soru bulunamadı.", "danger", "/admin/sorular");
        }
        await kayit.destroy();
        mesajlaYonlendir(req, res, next, "Soru silindi.", "success", "/admin/sorular");
    } catch (err) {
        return next(err);
    }
};
