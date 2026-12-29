const { Op } = require("sequelize");
const talep = require("../models/talep");
const { yoneticiMi } = require("./yetki");

const MAKS_RED = 2;

async function talepEngeli(secilenIlan, req) {
    if (!secilenIlan.onaylandi || secilenIlan.tur !== "Bulundu" || secilenIlan.durum !== "Aktif") {
        return {
            kod: "uygun-degil",
            mesaj: "Bu ilana talep oluşturulamaz. Talep sadece yayındaki ve henüz teslim edilmemiş \"Bulundu\" ilanlarına açılabilir.",
            renk: "secondary"
        };
    }
    if (yoneticiMi(req)) {
        return { kod: "admin", mesaj: "Güvenlik ofisi hesapları talep oluşturmaz.", renk: "secondary" };
    }
    if (secilenIlan.kullaniciId === req.session.kullaniciId) {
        return { kod: "sahibi", mesaj: "Kendi ilanınıza talep oluşturamazsınız.", renk: "secondary" };
    }

    const onayliTalep = await talep.findOne({
        where: { ilanId: secilenIlan.id, durum: "Onaylandı" },
        attributes: ["id", "kullaniciId"],
        raw: true
    });
    if (onayliTalep) {
        if (onayliTalep.kullaniciId === req.session.kullaniciId) {
            return {
                kod: "onaylandi",
                mesaj: "Talebiniz onaylandı: eşyanızı öğrenci kartınızla güvenlik ofisinden teslim alabilirsiniz.",
                renk: "success"
            };
        }
        return { kod: "sahibi-bulundu", mesaj: "Bu eşyanın sahibi bulundu.", renk: "info" };
    }

    if (!req.kullanici) {
        return { kod: "giris", mesaj: "Talep oluşturmak için giriş yapmalısınız.", renk: "secondary" };
    }

    const oncekiler = await talep.findAll({
        where: { ilanId: secilenIlan.id, kullaniciId: req.session.kullaniciId },
        attributes: ["durum"],
        raw: true
    });
    if (oncekiler.some((t) => t.durum === "Beklemede")) {
        return {
            kod: "inceleniyor",
            mesaj: "Talebiniz inceleniyor. Güvenlik ofisi tarifinizi ilanın gizli detayıyla karşılaştıracak; sonucu profilinizde göreceksiniz.",
            renk: "warning"
        };
    }
    const redSayisi = oncekiler.filter((t) => t.durum === "Reddedildi").length;
    if (redSayisi >= MAKS_RED) {
        return {
            kod: "hak-doldu",
            mesaj: "Bu ilan için talep hakkınız doldu (" + MAKS_RED + " talebiniz reddedildi). Bir yanlışlık olduğunu düşünüyorsanız güvenlik ofisine başvurun.",
            renk: "secondary"
        };
    }

    return null;
}

async function sahibiBulunanIlanIdleri() {
    const satirlar = await talep.findAll({
        where: { durum: "Onaylandı" },
        attributes: ["ilanId"],
        raw: true
    });
    return satirlar.map((s) => s.ilanId);
}

async function sahibiBulunanlariIsaretle(ilanlar) {
    if (ilanlar.length === 0) {
        return;
    }
    const satirlar = await talep.findAll({
        where: { durum: "Onaylandı", ilanId: { [Op.in]: ilanlar.map((i) => i.id) } },
        attributes: ["ilanId"],
        raw: true
    });
    const idler = satirlar.map((s) => s.ilanId);
    ilanlar.forEach((i) => {
        i.sahibiBulundu = i.durum === "Aktif" && idler.includes(i.id);
    });
}


const SUREC_DURUMLARI = ["Beklemede", "Onaylandı"];
const TALEP_SURECI_MESAJI = "Bu ilan için talep süreci devam ediyor. Değişiklik için güvenlik ofisine başvurun.";

async function talepSurecindekiIlanIdleri(ilanIdleri) {
    if (ilanIdleri.length === 0) {
        return [];
    }
    const satirlar = await talep.findAll({
        where: { ilanId: { [Op.in]: ilanIdleri }, durum: { [Op.in]: SUREC_DURUMLARI } },
        attributes: ["ilanId"],
        raw: true
    });
    return [...new Set(satirlar.map((s) => s.ilanId))];
}

async function talepSurecindeMi(ilanId) {
    const sayi = await talep.count({ where: { ilanId: ilanId, durum: { [Op.in]: SUREC_DURUMLARI } } });
    return sayi > 0;
}

module.exports = {
    talepEngeli,
    sahibiBulunanIlanIdleri,
    sahibiBulunanlariIsaretle,
    talepSurecindekiIlanIdleri,
    talepSurecindeMi,
    TALEP_SURECI_MESAJI
};
