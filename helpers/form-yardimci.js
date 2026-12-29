function dogrulamaMesajlari(err) {
    if (err.name === "SequelizeValidationError") {
        return err.errors.map((e) => e.message);
    }
    if (err.name === "AggregateError" && err.errors.length > 0 && err.errors[0].errors) {
        return dogrulamaMesajlari(err.errors[0].errors);
    }
    return null;
}

function mesajlaYonlendir(req, res, next, metin, sinif, adres) {
    req.session.message = { text: metin, class: sinif };
    req.session.save((err) => {
        if (err) {
            return next(err);
        }
        res.redirect(adres);
    });
}

const PROFIL_ADRESLERI = ["/profil", "/profil/ilanlarim", "/profil/taleplerim"];
function profilDonusAdresi(req, varsayilan) {
    const donus = req.body ? req.body.donus : undefined;
    return PROFIL_ADRESLERI.includes(donus) ? donus : varsayilan;
}

function sifreHatalari(sifre, sifreTekrar) {
    const hatalar = [];
    if (sifre.length < 6) {
        hatalar.push("Şifre en az 6 karakter olmalı.");
    } else if (sifre.length > 72) {
        hatalar.push("Şifre en fazla 72 karakter olabilir.");
    }
    if (sifre !== sifreTekrar) {
        hatalar.push("Şifreler eşleşmiyor.");
    }
    return hatalar;
}

module.exports = { dogrulamaMesajlari, mesajlaYonlendir, profilDonusAdresi, sifreHatalari };
