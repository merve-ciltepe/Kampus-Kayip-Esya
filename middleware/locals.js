const yardimci = require("../helpers/veri-yardimci");
const { adminMi, yoneticiMi } = require("../helpers/yetki");

module.exports = (req, res, next) => {
    res.locals.siteAdi = "Kampüs Kayıp Eşya";

    let yol = req.path;
    if (yol.length > 1 && yol.endsWith("/")) {
        yol = yol.slice(0, -1);
    }
    res.locals.aktifYol = yol;

    res.locals.tarihFormatla = yardimci.tarihFormatla;
    res.locals.bugunTarihi = yardimci.bugunTarihi;
    res.locals.kapakFotografi = yardimci.kapakFotografi;
    res.locals.duyuruKapak = yardimci.duyuruKapak;

    if (req.kullanici) {
        res.locals.kullanici = {
            girisYapti: true,
            id: req.kullanici.id,
            adSoyad: req.kullanici.adSoyad,
            ad: req.kullanici.adSoyad.split(" ")[0],
            rolAdi: req.kullanici.rolAdi,
            yetki: req.kullanici.yetki
        };
    } else {
        res.locals.kullanici = { girisYapti: false };
    }
    res.locals.isAdmin = adminMi(req);
    res.locals.isModerator = yoneticiMi(req);

    res.locals.message = req.session.message;
    delete req.session.message;

    res.locals.eskiForm = req.session.eskiForm || null;
    delete req.session.eskiForm;

    res.locals.cerezOnaylandi = req.cookies.cerez_onay === "1";

    next();
};
