const slugify = require("slugify");
const { Op } = require("sequelize");

function slugField(metin) {
    return slugify(String(metin || ""), {
        replacement: "-",
        lower: true,
        strict: true,
        locale: "tr",
        trim: true
    });
}

async function benzersizSlug(model, metin, haricId) {
    let temel = slugField(metin);
    if (temel === "") {
        temel = model.name;
    }

    let aday = temel;
    let sayac = 2;

    while (true) {
        const kosul = { slug: aday };
        if (haricId) {
            kosul.id = { [Op.ne]: haricId };
        }
        const kullanan = await model.findOne({ where: kosul, attributes: ["id"] });
        if (!kullanan) {
            return aday;
        }
        aday = temel + "-" + sayac;
        sayac++;
    }
}

async function adminSlugu(model, girilen, baslik, haricId) {
    if (girilen === "") {
        return { slug: await benzersizSlug(model, baslik, haricId), hata: null };
    }
    const slug = slugField(girilen);
    if (slug === "") {
        return { slug: slug, hata: "Slug en az bir harf ya da rakam içermeli." };
    }
    if (slug.length > 200) {
        return { slug: slug, hata: "Slug en fazla 200 karakter olabilir." };
    }
    if (await benzersizSlug(model, slug, haricId) !== slug) {
        return { slug: slug, hata: "\"" + slug + "\" adresi başka bir kayıtta kullanılıyor." };
    }
    return { slug: slug, hata: null };
}

module.exports = { slugField, benzersizSlug, adminSlugu };
