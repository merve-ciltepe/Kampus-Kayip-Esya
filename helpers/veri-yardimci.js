exports.tarihFormatla = (tarih) => {
    const parca = tarih.split("-");
    return parca[2] + "." + parca[1] + "." + parca[0];
};

exports.htmlTemizle = (html) => {
    return String(html || "")
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, "\"")
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, "&")
        .replace(/\s+/g, " ")
        .trim();
};

exports.duyuruOzet = (icerik) => {
    let ozet = exports.htmlTemizle(icerik);
    if (ozet.length > 140) {
        ozet = ozet.substring(0, 140) + "...";
    }
    return ozet;
};

exports.bugunTarihi = () => {
    return exports.gunOncesiTarihi(0);
};

exports.gunOncesiTarihi = (kacGun) => {
    const tarih = new Date();
    tarih.setDate(tarih.getDate() - kacGun);
    return tarihMetni(tarih);
};

exports.gunBaslangici = (kacGun) => {
    const tarih = new Date();
    tarih.setDate(tarih.getDate() - kacGun);
    tarih.setHours(0, 0, 0, 0);
    return tarih;
};

function tarihMetni(tarih) {
    const yil = tarih.getFullYear();
    const ay = String(tarih.getMonth() + 1).padStart(2, "0");
    const gun = String(tarih.getDate()).padStart(2, "0");
    return yil + "-" + ay + "-" + gun;
}

exports.kapakFotografi = (ilan) => {
    if (ilan.fotograflar && ilan.fotograflar.length > 0) {
        return ilan.fotograflar[0].dosyaYolu;
    }
    return "/static/img/varsayilan-ilan.svg";
};

exports.duyuruKapak = (duyuru) => {
    return duyuru.kapakResmi || "/static/img/varsayilan-duyuru.svg";
};
