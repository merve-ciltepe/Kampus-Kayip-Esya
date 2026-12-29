const kategori = require("../models/kategori");
const konum = require("../models/konum");
const ilan = require("../models/ilan");
const ilanFotograf = require("../models/ilan-fotograf");
const { MAKS_FOTOGRAF, dosyaAdresi, dosyayiSil } = require("./resim-yukle");

function formuOku(body) {
    return {
        tur: String(body.tur || ""),
        baslik: String(body.baslik || "").trim(),
        kategoriId: String(body.kategoriId || ""),
        konumId: String(body.konumId || ""),
        tarih: String(body.tarih || ""),
        aciklama: String(body.aciklama || "").trim(),
        gizliDetay: String(body.gizliDetay || "").trim(),
        durum: String(body.durum || ""),
        slug: String(body.slug || "").trim()
    };
}

async function secenekleriGetir() {
    const kategoriler = await kategori.findAll({ raw: true });
    const konumlar = await konum.findAll({ raw: true });
    return { kategoriler: kategoriler, konumlar: konumlar };
}


async function formuKontrolEt(values, req, kalanFotograf) {
    const hatalar = [];

    if (req.yuklemeHatasi) {
        hatalar.push(req.yuklemeHatasi);
    }

    const kategoriId = Number(values.kategoriId);
    const secilenKategori = Number.isInteger(kategoriId) ? await kategori.findByPk(kategoriId) : null;
    if (!secilenKategori) {
        hatalar.push("Geçerli bir kategori seçin.");
    }

    const konumId = Number(values.konumId);
    const secilenKonum = Number.isInteger(konumId) ? await konum.findByPk(konumId) : null;
    if (!secilenKonum) {
        hatalar.push("Geçerli bir konum seçin.");
    }

    if (kalanFotograf + req.files.length > MAKS_FOTOGRAF) {
        hatalar.push("Bir ilanda en fazla " + MAKS_FOTOGRAF + " fotoğraf olabilir. Şu an " +
            kalanFotograf + " fotoğraf kalıyor, en fazla " + (MAKS_FOTOGRAF - kalanFotograf) + " tane ekleyebilirsiniz.");
    }

    return hatalar;
}

function ilanAlanlari(values) {
    let gizliDetay = null;
    if (values.tur === "Bulundu" && values.gizliDetay !== "") {
        gizliDetay = values.gizliDetay;
    }
    return {
        tur: values.tur,
        baslik: values.baslik,
        aciklama: values.aciklama,
        tarih: values.tarih,
        kategoriId: Number(values.kategoriId),
        konumId: Number(values.konumId),
        gizliDetay: gizliDetay
    };
}


async function ilanVeFotograflari(id) {
    return await ilan.findByPk(id, {
        include: [{ model: ilanFotograf, as: "fotograflar" }],
        order: [[{ model: ilanFotograf, as: "fotograflar" }, "id", "ASC"]]
    });
}

function silinecekFotografIdleri(body) {
    return [].concat(body.silinecekFotograflar || []).map(Number);
}

async function fotograflariEkle(ilanId, dosyalar) {
    for (const file of dosyalar) {
        await ilanFotograf.create({
            ilanId: ilanId,
            dosyaYolu: dosyaAdresi("ilanlar", file.filename)
        });
    }
}

async function fotograflariSil(fotograflar) {
    for (const foto of fotograflar) {
        await foto.destroy();
        dosyayiSil(foto.dosyaYolu);
    }
}

async function ilaniSil(kayit) {
    const fotograflar = await ilanFotograf.findAll({ where: { ilanId: kayit.id }, raw: true });
    await kayit.destroy();
    fotograflar.forEach((foto) => dosyayiSil(foto.dosyaYolu));
}

module.exports = {
    formuOku,
    secenekleriGetir,
    formuKontrolEt,
    ilanAlanlari,
    ilanVeFotograflari,
    silinecekFotografIdleri,
    fotograflariEkle,
    fotograflariSil,
    ilaniSil
};
