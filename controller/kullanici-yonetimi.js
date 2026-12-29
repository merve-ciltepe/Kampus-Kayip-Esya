const bcrypt = require("bcrypt");
const { Op, fn, col } = require("sequelize");

const kullanici = require("../models/kullanici");
const rol = require("../models/rol");
const ilan = require("../models/ilan");
const soru = require("../models/soru");
const talep = require("../models/talep");

const { YETKI_SEVIYELERI, YETKI_ADLARI, TEMEL_ROLLER, TEMEL_ROL_IDLERI } = require("../helpers/yetki");
const { dogrulamaMesajlari, mesajlaYonlendir, sifreHatalari } = require("../helpers/form-yardimci");

const EMAIL_KALIBI = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function rolleriGetir() {
    return rol.findAll({ attributes: ["id", "ad", "yetkiSeviyesi"], order: [["ad", "ASC"]], raw: true });
}

function digerAdminSayisi(haricId) {
    return kullanici.count({
        where: { onayli: true, id: { [Op.ne]: haricId } },
        include: { model: rol, where: { yetkiSeviyesi: "admin" }, attributes: [] }
    });
}

const KULLANICI_DONUS_ADRESLERI = ["/admin", "/admin/kullanicilar", "/admin/kullanicilar?onay=bekleyen"];
function kullaniciDonusAdresi(req) {
    const donus = req.body ? req.body.donus : undefined;
    return KULLANICI_DONUS_ADRESLERI.includes(donus) ? donus : "/admin/kullanicilar";
}

exports.kullanicilar = async (req, res, next) => {
    try {
        const rolFiltresi = Number(req.query.rol) || null;
        const onayFiltresi = ["bekleyen", "onayli"].includes(req.query.onay) ? req.query.onay : "";

        const kosul = {};
        if (rolFiltresi) {
            kosul.rolId = rolFiltresi;
        }
        if (onayFiltresi === "bekleyen") {
            kosul.onayli = false;
        } else if (onayFiltresi === "onayli") {
            kosul.onayli = true;
        }

       
        const kullanicilar = await kullanici.findAll({
            where: kosul,
            attributes: { exclude: ["sifre"] },
            include: { model: rol, attributes: ["ad", "yetkiSeviyesi"] },
            order: [["onayli", "ASC"], ["id", "ASC"]]
        });

        const ilanSayilari = await ilan.findAll({
            attributes: ["kullaniciId", [fn("COUNT", col("id")), "sayi"]],
            group: ["kullaniciId"],
            raw: true
        });
        kullanicilar.forEach((kisi) => {
            const satir = ilanSayilari.find((s) => s.kullaniciId === kisi.id);
            kisi.ilanSayisi = satir ? Number(satir.sayi) : 0;
        });

        res.render("admin/kullanicilar", {
            title: "Kullanıcılar",
            kullanicilar: kullanicilar,
            roller: await rolleriGetir(),
            filtre: { rol: rolFiltresi, onay: onayFiltresi },
            bekleyenSayisi: await kullanici.count({ where: { onayli: false } })
        });
    } catch (err) {
        return next(err);
    }
};

function kullaniciFormuOku(req) {
    const body = req.body || {};
    return {
        adSoyad: String(body.adSoyad || "").trim(),
        email: String(body.email || "").trim().toLowerCase(),
        sifre: String(body.sifre || ""),
        sifreTekrar: String(body.sifreTekrar || ""),
        rolId: Number(body.rolId) || null,
        onayli: body.onayli === "1"
    };
}

async function kullaniciFormuKontrol(values, duzenlenen, req) {
    const hatalar = [];

    if (values.adSoyad === "") {
        hatalar.push("Ad soyad boş bırakılamaz.");
    } else if (values.adSoyad.length > 100) {
        hatalar.push("Ad soyad en fazla 100 karakter olabilir.");
    }

    if (!EMAIL_KALIBI.test(values.email) || values.email.length > 255) {
        hatalar.push("Geçerli bir e-posta adresi girin.");
    } else {
        const kosul = { email: values.email };
        if (duzenlenen) {
            kosul.id = { [Op.ne]: duzenlenen.id };
        }
        if (await kullanici.findOne({ where: kosul, attributes: ["id"] })) {
            hatalar.push("Bu e-posta adresi başka bir kullanıcıda kayıtlı.");
        }
    }

    if (!duzenlenen || values.sifre !== "" || values.sifreTekrar !== "") {
        hatalar.push(...sifreHatalari(values.sifre, values.sifreTekrar));
    }

    const secilenRol = values.rolId ? await rol.findByPk(values.rolId, { raw: true }) : null;
    if (!secilenRol) {
        hatalar.push("Geçerli bir kategori (rol) seçin.");
    }

    if (duzenlenen && secilenRol) {
        const kendisiMi = duzenlenen.id === req.kullanici.id;
        const suAnAdminMi = duzenlenen.rol.yetkiSeviyesi === "admin" && duzenlenen.onayli;
        const adminKaliyorMu = secilenRol.yetkiSeviyesi === "admin" && values.onayli;

        if (kendisiMi && secilenRol.yetkiSeviyesi !== "admin") {
            hatalar.push("Kendi yetkinizi düşüremezsiniz (admin yetkili bir rolde kalmalısınız).");
        }
        if (kendisiMi && !values.onayli) {
            hatalar.push("Kendi hesabınızın onayını kaldıramazsınız.");
        }
        if (!kendisiMi && suAnAdminMi && !adminKaliyorMu && await digerAdminSayisi(duzenlenen.id) === 0) {
            hatalar.push("Bu kullanıcı sistemdeki son admin; yetkisi düşürülemez ve onayı kaldırılamaz.");
        }
    }
    return hatalar;
}

async function kullaniciFormunuGoster(res, sayfa, title, values, hatalar, duzenlenenId) {
    res.render(sayfa, {
        title: title,
        values: values,
        hatalar: hatalar,
        roller: await rolleriGetir(),
        duzenlenenId: duzenlenenId
    });
}

exports.kullaniciEkle = async (req, res, next) => {
    try {
        await kullaniciFormunuGoster(res, "admin/kullanici-ekle", "Kullanıcı Ekle",
            { adSoyad: "", email: "", rolId: TEMEL_ROLLER.UYE, onayli: true }, [], null);
    } catch (err) {
        return next(err);
    }
};

exports.kullaniciEkleKaydet = async (req, res, next) => {
    const values = kullaniciFormuOku(req);
    try {
        const hatalar = await kullaniciFormuKontrol(values, null, req);
        if (hatalar.length > 0) {
            return kullaniciFormunuGoster(res, "admin/kullanici-ekle", "Kullanıcı Ekle", values, hatalar, null);
        }

        await kullanici.create({
            adSoyad: values.adSoyad,
            email: values.email,
            sifre: await bcrypt.hash(values.sifre, 10),
            rolId: values.rolId,
            onayli: values.onayli
        });
        mesajlaYonlendir(req, res, next, values.adSoyad + " eklendi.", "success", "/admin/kullanicilar");
    } catch (err) {
        const mesajlar = dogrulamaMesajlari(err);
        if (mesajlar) {
            return kullaniciFormunuGoster(res, "admin/kullanici-ekle", "Kullanıcı Ekle", values, mesajlar, null);
        }
        return next(err);
    }
};

function duzenlenecekKullanici(id) {
    return kullanici.findByPk(id, { include: { model: rol, attributes: ["yetkiSeviyesi"] } });
}

exports.kullaniciDuzenle = async (req, res, next) => {
    try {
        const kayit = await duzenlenecekKullanici(req.params.id);
        if (!kayit) {
            return res.status(404).render("error/404", { title: "Kullanıcı Bulunamadı" });
        }
        
        await kullaniciFormunuGoster(res, "admin/kullanici-duzenle", "Kullanıcı Düzenle", {
            adSoyad: kayit.adSoyad,
            email: kayit.email,
            rolId: kayit.rolId,
            onayli: kayit.onayli
        }, [], kayit.id);
    } catch (err) {
        return next(err);
    }
};

exports.kullaniciGuncelle = async (req, res, next) => {
    const values = kullaniciFormuOku(req);
    try {
        const kayit = await duzenlenecekKullanici(req.params.id);
        if (!kayit) {
            return res.status(404).render("error/404", { title: "Kullanıcı Bulunamadı" });
        }
        const hatalar = await kullaniciFormuKontrol(values, kayit, req);
        if (hatalar.length > 0) {
            return kullaniciFormunuGoster(res, "admin/kullanici-duzenle", "Kullanıcı Düzenle", values, hatalar, kayit.id);
        }

        kayit.adSoyad = values.adSoyad;
        kayit.email = values.email;
        kayit.rolId = values.rolId;
        kayit.onayli = values.onayli;
        if (values.sifre !== "") {
            kayit.sifre = await bcrypt.hash(values.sifre, 10);
        }
        await kayit.save();
        mesajlaYonlendir(req, res, next, values.adSoyad + " güncellendi.", "success", "/admin/kullanicilar");
    } catch (err) {
        const mesajlar = dogrulamaMesajlari(err);
        if (mesajlar) {
            return kullaniciFormunuGoster(res, "admin/kullanici-duzenle", "Kullanıcı Düzenle", values, mesajlar, Number(req.params.id));
        }
        return next(err);
    }
};

exports.kullaniciOnayla = async (req, res, next) => {
    try {
        const adres = kullaniciDonusAdresi(req);
        const kayit = await kullanici.findByPk(req.params.id);
        if (!kayit) {
            return mesajlaYonlendir(req, res, next, "Kullanıcı bulunamadı.", "danger", adres);
        }
        kayit.onayli = true;
        await kayit.save();
        mesajlaYonlendir(req, res, next, kayit.adSoyad + " onaylandı; artık giriş yapabilir.", "success", adres);
    } catch (err) {
        return next(err);
    }
};

exports.kullaniciOnayKaldir = async (req, res, next) => {
    try {
        const adres = kullaniciDonusAdresi(req);
        const kayit = await duzenlenecekKullanici(req.params.id);
        if (!kayit) {
            return mesajlaYonlendir(req, res, next, "Kullanıcı bulunamadı.", "danger", adres);
        }
        if (kayit.id === req.kullanici.id) {
            return mesajlaYonlendir(req, res, next, "Kendi hesabınızın onayını kaldıramazsınız.", "warning", adres);
        }
        if (kayit.rol.yetkiSeviyesi === "admin" && kayit.onayli && await digerAdminSayisi(kayit.id) === 0) {
            return mesajlaYonlendir(req, res, next, "Bu kullanıcı sistemdeki son admin; pasifleştirilemez.", "warning", adres);
        }
        kayit.onayli = false;
        await kayit.save();
        mesajlaYonlendir(req, res, next,
            kayit.adSoyad + " pasifleştirildi; tekrar onaylanana kadar giriş yapamaz.", "success", adres);
    } catch (err) {
        return next(err);
    }
};


exports.kullaniciSil = async (req, res, next) => {
    try {
        const adres = "/admin/kullanicilar";
        const kayit = await duzenlenecekKullanici(req.params.id);
        if (!kayit) {
            return mesajlaYonlendir(req, res, next, "Kullanıcı bulunamadı.", "danger", adres);
        }
        if (kayit.id === req.kullanici.id) {
            return mesajlaYonlendir(req, res, next, "Kendinizi silemezsiniz.", "warning", adres);
        }
        if (kayit.rol.yetkiSeviyesi === "admin" && kayit.onayli && await digerAdminSayisi(kayit.id) === 0) {
            return mesajlaYonlendir(req, res, next, "Bu kullanıcı sistemdeki son admin; silinemez.", "warning", adres);
        }

        const ilanSayisi = await ilan.count({ where: { kullaniciId: kayit.id } });
        const soruSayisi = await soru.count({ where: { kullaniciId: kayit.id } });
        const talepSayisi = await talep.count({ where: { kullaniciId: kayit.id } });
        if (ilanSayisi + soruSayisi + talepSayisi > 0) {
            return mesajlaYonlendir(req, res, next,
                kayit.adSoyad + " silinemez: " + ilanSayisi + " ilanı, " + soruSayisi + " sorusu ve "
                + talepSayisi + " talebi var. Hesabı kapatmak için \"Pasifleştir\" butonunu kullanın; "
                + "kayıtları yerinde kalır, kişi giriş yapamaz.", "warning", adres);
        }

        await kayit.destroy();
        mesajlaYonlendir(req, res, next, kayit.adSoyad + " silindi.", "success", adres);
    } catch (err) {
        return next(err);
    }
};

exports.roller = async (req, res, next) => {
    try {
        const roller = await rol.findAll({ order: [["id", "ASC"]], raw: true });
        const sayilar = await kullanici.findAll({
            attributes: ["rolId", [fn("COUNT", col("id")), "sayi"]],
            group: ["rolId"],
            raw: true
        });
        roller.forEach((r) => {
            const satir = sayilar.find((s) => s.rolId === r.id);
            r.kullaniciSayisi = satir ? Number(satir.sayi) : 0;
            r.temelMi = TEMEL_ROL_IDLERI.includes(r.id);
        });
        res.render("admin/roller", {
            title: "Roller",
            roller: roller,
            yetkiAdlari: YETKI_ADLARI
        });
    } catch (err) {
        return next(err);
    }
};

function rolFormuOku(req) {
    const body = req.body || {};
    return {
        ad: String(body.ad || "").trim(),
        yetkiSeviyesi: String(body.yetkiSeviyesi || ""),
        aciklama: String(body.aciklama || "").trim()
    };
}

async function rolFormuKontrol(values, duzenlenen) {
    const hatalar = [];
    if (values.ad.length < 2 || values.ad.length > 50) {
        hatalar.push("Rol adı 2 ile 50 karakter arasında olmalı.");
    } else {
        const kosul = { ad: values.ad };
        if (duzenlenen) {
            kosul.id = { [Op.ne]: duzenlenen.id };
        }
        if (await rol.findOne({ where: kosul, attributes: ["id"] })) {
            hatalar.push("Bu adda bir rol zaten var.");
        }
    }
    if (!YETKI_SEVIYELERI.includes(values.yetkiSeviyesi)) {
        hatalar.push("Geçerli bir yetki seviyesi seçin.");
    }
    if (values.aciklama.length > 255) {
        hatalar.push("Açıklama en fazla 255 karakter olabilir.");
    }

    if (duzenlenen && values.yetkiSeviyesi !== duzenlenen.yetkiSeviyesi) {
        if (TEMEL_ROL_IDLERI.includes(duzenlenen.id)) {
            hatalar.push("Temel rollerin (Admin, Moderatör, Üye) yetki seviyesi değiştirilemez; adını ve açıklamasını değiştirebilirsiniz.");
        } else if (duzenlenen.yetkiSeviyesi === "admin") {
            const baskaAdmin = await kullanici.count({
                where: { onayli: true },
                include: { model: rol, where: { yetkiSeviyesi: "admin", id: { [Op.ne]: duzenlenen.id } }, attributes: [] }
            });
            if (baskaAdmin === 0) {
                hatalar.push("Bu rolün yetkisi düşürülürse sistemde onaylı admin kalmaz.");
            }
        }
    }
    return hatalar;
}

function rolFormunuGoster(res, sayfa, title, values, hatalar, duzenlenen) {
    res.render(sayfa, {
        title: title,
        values: values,
        hatalar: hatalar,
        yetkiAdlari: YETKI_ADLARI,
        duzenlenenId: duzenlenen ? duzenlenen.id : null,
        temelMi: duzenlenen ? TEMEL_ROL_IDLERI.includes(duzenlenen.id) : false
    });
}

exports.rolEkle = (req, res) => {
    rolFormunuGoster(res, "admin/rol-ekle", "Rol Ekle", { ad: "", yetkiSeviyesi: "uye", aciklama: "" }, [], null);
};

exports.rolEkleKaydet = async (req, res, next) => {
    const values = rolFormuOku(req);
    try {
        const hatalar = await rolFormuKontrol(values, null);
        if (hatalar.length > 0) {
            return rolFormunuGoster(res, "admin/rol-ekle", "Rol Ekle", values, hatalar, null);
        }
        await rol.create({ ad: values.ad, yetkiSeviyesi: values.yetkiSeviyesi, aciklama: values.aciklama || null });
        mesajlaYonlendir(req, res, next, "\"" + values.ad + "\" rolü eklendi.", "success", "/admin/roller");
    } catch (err) {
        const mesajlar = dogrulamaMesajlari(err);
        if (mesajlar) {
            return rolFormunuGoster(res, "admin/rol-ekle", "Rol Ekle", values, mesajlar, null);
        }
        return next(err);
    }
};

exports.rolDuzenle = async (req, res, next) => {
    try {
        const kayit = await rol.findByPk(req.params.id);
        if (!kayit) {
            return res.status(404).render("error/404", { title: "Rol Bulunamadı" });
        }
        rolFormunuGoster(res, "admin/rol-duzenle", "Rol Düzenle", {
            ad: kayit.ad,
            yetkiSeviyesi: kayit.yetkiSeviyesi,
            aciklama: kayit.aciklama || ""
        }, [], kayit);
    } catch (err) {
        return next(err);
    }
};

exports.rolGuncelle = async (req, res, next) => {
    const values = rolFormuOku(req);
    let kayit = null;
    try {
        kayit = await rol.findByPk(req.params.id);
        if (!kayit) {
            return res.status(404).render("error/404", { title: "Rol Bulunamadı" });
        }
        if (values.yetkiSeviyesi === "" && TEMEL_ROL_IDLERI.includes(kayit.id)) {
            values.yetkiSeviyesi = kayit.yetkiSeviyesi;
        }
        const hatalar = await rolFormuKontrol(values, kayit);
        if (hatalar.length > 0) {
            return rolFormunuGoster(res, "admin/rol-duzenle", "Rol Düzenle", values, hatalar, kayit);
        }
        kayit.ad = values.ad;
        kayit.yetkiSeviyesi = values.yetkiSeviyesi;
        kayit.aciklama = values.aciklama || null;
        await kayit.save();
        mesajlaYonlendir(req, res, next, "\"" + values.ad + "\" rolü güncellendi.", "success", "/admin/roller");
    } catch (err) {
        const mesajlar = dogrulamaMesajlari(err);
        if (mesajlar && kayit) {
            return rolFormunuGoster(res, "admin/rol-duzenle", "Rol Düzenle", values, mesajlar, kayit);
        }
        return next(err);
    }
};

exports.rolSil = async (req, res, next) => {
    try {
        const adres = "/admin/roller";
        const kayit = await rol.findByPk(req.params.id);
        if (!kayit) {
            return mesajlaYonlendir(req, res, next, "Rol bulunamadı.", "danger", adres);
        }
        if (TEMEL_ROL_IDLERI.includes(kayit.id)) {
            return mesajlaYonlendir(req, res, next,
                "\"" + kayit.ad + "\" temel bir rol; silinemez.", "warning", adres);
        }
        const kullaniciSayisi = await kullanici.count({ where: { rolId: kayit.id } });
        if (kullaniciSayisi > 0) {
            return mesajlaYonlendir(req, res, next,
                "\"" + kayit.ad + "\" rolünde " + kullaniciSayisi + " kullanıcı var; önce bu kullanıcıları başka bir role taşıyın.",
                "warning", adres);
        }
        await kayit.destroy();
        mesajlaYonlendir(req, res, next, "\"" + kayit.ad + "\" rolü silindi.", "success", adres);
    } catch (err) {
        return next(err);
    }
};
