const ilan = require("../models/ilan");
const talep = require("../models/talep");
const kategori = require("../models/kategori");
const konum = require("../models/konum");
const ilanFotograf = require("../models/ilan-fotograf");

const { talepEngeli } = require("../helpers/talep-yardimci");
const { dogrulamaMesajlari, mesajlaYonlendir, profilDonusAdresi } = require("../helpers/form-yardimci");

async function ilaniGetir(slug) {
    return await ilan.findOne({
        where: { slug: slug },
        attributes: { exclude: ["gizliDetay"] },
        include: [
            { model: kategori },
            { model: konum },
            { model: ilanFotograf, as: "fotograflar" }
        ]
    });
}

function formuGoster(res, secilenIlan, tarif, hatalar) {
    res.render("user/talep-olustur", {
        title: "Bu eşya benim",
        ilan: secilenIlan,
        tarif: tarif,
        hatalar: hatalar
    });
}

exports.talepFormu = async (req, res, next) => {
    try {
        const secilenIlan = await ilaniGetir(req.params.slug);
        if (!secilenIlan || !secilenIlan.onaylandi) {
            return res.status(404).render("error/404", { title: "İlan Bulunamadı" });
        }
        const engel = await talepEngeli(secilenIlan, req);
        if (engel) {
            return mesajlaYonlendir(req, res, next, engel.mesaj, "warning", "/ilan/" + secilenIlan.slug);
        }
        formuGoster(res, secilenIlan, "", []);
    } catch (err) {
        return next(err);
    }
};

exports.talepKaydet = async (req, res, next) => {
    const tarif = String((req.body && req.body.tarif) || "").trim();
    let secilenIlan = null;
    try {
        secilenIlan = await ilaniGetir(req.params.slug);
        if (!secilenIlan || !secilenIlan.onaylandi) {
            return res.status(404).render("error/404", { title: "İlan Bulunamadı" });
        }
        const engel = await talepEngeli(secilenIlan, req);
        if (engel) {
            return mesajlaYonlendir(req, res, next, engel.mesaj, "warning", "/ilan/" + secilenIlan.slug);
        }

       
        await talep.create({
            tarif: tarif,
            ilanId: secilenIlan.id,
            kullaniciId: req.session.kullaniciId
        });

        mesajlaYonlendir(req, res, next, "Talebiniz alındı, güvenlik ofisi inceleyecek.", "success", "/profil/taleplerim");
    } catch (err) {
        const mesajlar = dogrulamaMesajlari(err);
        if (mesajlar && secilenIlan) {
            return formuGoster(res, secilenIlan, tarif, mesajlar);
        }
        return next(err);
    }
};

exports.talepGeriCek = async (req, res, next) => {
    try {
        const kayit = await talep.findByPk(req.params.id);
        if (!kayit) {
            return res.status(404).render("error/404", { title: "Talep Bulunamadı" });
        }
        if (kayit.kullaniciId !== req.session.kullaniciId) {
            return res.status(403).render("error/403", {
                title: "Yetkiniz Yok",
                aciklama: "Sadece kendi taleplerinizi geri çekebilirsiniz."
            });
        }
        const adres = profilDonusAdresi(req, "/profil/taleplerim");
        if (kayit.durum !== "Beklemede") {
            return mesajlaYonlendir(req, res, next,
                "Sonuçlanmış bir talep geri çekilemez.", "warning", adres);
        }
        await kayit.destroy();
        mesajlaYonlendir(req, res, next, "Talebiniz geri çekildi.", "success", adres);
    } catch (err) {
        return next(err);
    }
};
