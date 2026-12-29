const express = require("express");
const csrf = require("csurf");
const { yuklenenleriSil } = require("../helpers/resim-yukle");

const csrfKoruma = csrf();

const tokenUretici = csrf({ ignoreMethods: ["GET", "HEAD", "OPTIONS", "POST"] });

const DOSYALI_ADRESLER = [
    "/ilan-ekle",
    "/profil/ilan/:id/duzenle",
    "/admin/ilanlar/:id/duzenle",
    "/admin/duyuru-ekle",
    "/admin/duyurular/:id/duzenle",
    "/admin/galeri"
];

function tokeniSayfalaraAc(req, res) {
    res.locals.csrfToken = req.csrfToken();
}

const csrfGenel = express.Router();

csrfGenel.post(DOSYALI_ADRESLER, (req, res, next) => {
    req.csrfMulterdenSonra = true;
    next();
});

csrfGenel.use((req, res, next) => {
    const middleware = req.csrfMulterdenSonra ? tokenUretici : csrfKoruma;
    middleware(req, res, (err) => {
        if (err) {
            return next(err);
        }
        tokeniSayfalaraAc(req, res);
        next();
    });
});

function csrfDosyali(req, res, next) {
    csrfKoruma(req, res, (err) => {
        if (err) {
            yuklenenleriSil(req.files);
            return next(err);
        }
        tokeniSayfalaraAc(req, res);
        next();
    });
}

module.exports = { csrfGenel, csrfDosyali };
