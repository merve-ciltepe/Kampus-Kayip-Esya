const bcrypt = require("bcrypt");
const kullanici = require("../models/kullanici");
const rol = require("../models/rol");
const { TEMEL_ROLLER } = require("../helpers/yetki");
const { onlinedenCikar } = require("../middleware/online-sayaci");
const { sifreHatalari } = require("../helpers/form-yardimci");

const OTUZ_GUN = 30 * 24 * 60 * 60 * 1000;


function guvenliAdresMi(url) {
    return typeof url === "string"
        && url.startsWith("/")
        && !url.startsWith("//")
        && !url.includes("\\");
}

exports.kayitSayfasi = async (req, res, next) => {
    try {
        if (req.kullanici) {
            return res.redirect("/");
        }
        res.render("auth/kayit", {
            title: "Kayıt Ol",
            hatalar: [],
            girilen: { adSoyad: "", email: "" }
        });
    } catch (err) {
        return next(err);
    }
};

exports.kayitOl = async (req, res, next) => {
    try {
        if (req.kullanici) {
            return res.redirect("/");
        }

        const adSoyad = String(req.body.adSoyad || "").trim();
        const email = String(req.body.email || "").trim().toLowerCase();
        const sifre = String(req.body.sifre || "");
        const sifreTekrar = String(req.body.sifreTekrar || "");

        const hatalar = [];

        if (adSoyad === "") {
            hatalar.push("Ad soyad boş bırakılamaz.");
        } else if (adSoyad.length > 100) {
            hatalar.push("Ad soyad en fazla 100 karakter olabilir.");
        }

        const emailKalibi = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailKalibi.test(email) || email.length > 255) {
            hatalar.push("Geçerli bir e-posta adresi girin.");
        } else {
            const kayitli = await kullanici.findOne({ where: { email: email }, attributes: ["id"] });
            if (kayitli) {
                hatalar.push("Bu e-posta adresiyle daha önce kayıt olunmuş.");
            }
        }

        hatalar.push(...sifreHatalari(sifre, sifreTekrar));

        if (hatalar.length > 0) {
            return res.render("auth/kayit", {
                title: "Kayıt Ol",
                hatalar: hatalar,
                girilen: { adSoyad: adSoyad, email: email }
            });
        }

        const hash = await bcrypt.hash(sifre, 10);

     
        await kullanici.create({
            adSoyad: adSoyad,
            email: email,
            sifre: hash,
            rolId: TEMEL_ROLLER.UYE,
            onayli: false
        });

        req.session.message = { text: "Kaydınız alındı. Yönetici onayladıktan sonra giriş yapabilirsiniz.", class: "success" };
        req.session.save((err) => {
            if (err) {
                return next(err);
            }
            res.redirect("/auth/giris");
        });
    } catch (err) {
        
        
        if (err.name === "SequelizeValidationError") {
            return res.render("auth/kayit", {
                title: "Kayıt Ol",
                hatalar: err.errors.map((e) => e.message),
                girilen: { adSoyad: String(req.body.adSoyad || "").trim(), email: String(req.body.email || "").trim() }
            });
        }
        return next(err);
    }
};

exports.girisSayfasi = async (req, res, next) => {
    try {
        if (req.kullanici) {
            return res.redirect("/");
        }

        const hatirlananEmail = req.cookies.hatirlananEmail || "";

        res.render("auth/giris", {
            title: "Giriş Yap",
            email: hatirlananEmail,
            beniHatirla: hatirlananEmail !== "",
            url: String(req.query.url || "")
        });
    } catch (err) {
        return next(err);
    }
};

exports.girisYap = async (req, res, next) => {
    try {
        if (req.kullanici) {
            return res.redirect("/");
        }

        const email = String(req.body.email || "").trim().toLowerCase();
        const sifre = String(req.body.sifre || "");
        const beniHatirla = req.body.beniHatirla === "1";
        const url = String(req.body.url || "");

     
        const kayit = await kullanici.findOne({
            where: { email: email },
            include: { model: rol, attributes: ["yetkiSeviyesi"] }
        });

       
        const sifreDogru = kayit && await bcrypt.compare(sifre, kayit.sifre);

        if (!sifreDogru) {
            return res.render("auth/giris", {
                title: "Giriş Yap",
                message: { text: "E-posta veya şifre hatalı", class: "danger" },
                email: email,
                beniHatirla: beniHatirla,
                url: url
            });
        }

        
        if (!kayit.onayli) {
            return res.render("auth/giris", {
                title: "Giriş Yap",
                message: { text: "Hesabınız henüz yönetici tarafından onaylanmadı.", class: "warning" },
                email: email,
                beniHatirla: beniHatirla,
                url: url
            });
        }

        onlinedenCikar(req.sessionID);

        req.session.regenerate((err) => {
            if (err) {
                return next(err);
            }

            
            req.session.isAuth = true;
            req.session.kullaniciId = kayit.id;

            if (beniHatirla) {
                req.session.cookie.maxAge = OTUZ_GUN;

               
                res.cookie("hatirlananEmail", kayit.email, {
                    httpOnly: true,
                    sameSite: "lax",
                    maxAge: OTUZ_GUN
                });
            } else {
                res.clearCookie("hatirlananEmail");
            }

            req.session.message = { text: "Hoş geldin, " + kayit.adSoyad + "!", class: "success" };

            let hedef = "/";
            if (guvenliAdresMi(url)) {
                hedef = url;
            } else if (kayit.rol.yetkiSeviyesi !== "uye") {
                hedef = "/admin";
            }

           
            req.session.save((err) => {
                if (err) {
                    return next(err);
                }
                res.redirect(hedef);
            });
        });
    } catch (err) {
        return next(err);
    }
};

exports.cikisYap = async (req, res, next) => {
    try {
        onlinedenCikar(req.sessionID);
        req.session.destroy((err) => {
            if (err) {
                return next(err);
            }
            res.clearCookie("connect.sid");
            res.redirect("/");
        });
    } catch (err) {
        return next(err);
    }
};
