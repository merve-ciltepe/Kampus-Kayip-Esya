const kullanici = require("../models/kullanici");
const rol = require("../models/rol");

async function kullaniciYukle(req, res, next) {
    req.kullanici = null;
    try {
        if (!req.session.isAuth) {
            return next();
        }

        const kayit = await kullanici.findByPk(req.session.kullaniciId, {
            attributes: ["id", "adSoyad", "email", "onayli"],
            include: [{ model: rol, attributes: ["ad", "yetkiSeviyesi"] }]
        });

        if (!kayit || !kayit.onayli) {
            return req.session.regenerate((err) => {
                if (err) {
                    return next(err);
                }
                req.session.message = {
                    text: "Oturumunuz kapatıldı: hesabınız pasif durumda ya da silinmiş. Güvenlik ofisiyle iletişime geçin.",
                    class: "warning"
                };
                next();
            });
        }

        req.kullanici = {
            id: kayit.id,
            adSoyad: kayit.adSoyad,
            email: kayit.email,
            rolAdi: kayit.rol.ad,
            yetki: kayit.rol.yetkiSeviyesi
        };
        next();
    } catch (err) {
        return next(err);
    }
}

module.exports = kullaniciYukle;
