const YETKI_SEVIYELERI = ["admin", "moderator", "uye"];

const YETKI_ADLARI = {
    admin: "Admin (tam yetki)",
    moderator: "Moderatör (yönetim paneli, sınırlı)",
    uye: "Üye (normal kullanıcı)"
};

const TEMEL_ROLLER = { ADMIN: 1, MODERATOR: 2, UYE: 3 };
const TEMEL_ROL_IDLERI = [TEMEL_ROLLER.ADMIN, TEMEL_ROLLER.MODERATOR, TEMEL_ROLLER.UYE];

function yetkiSeviyesi(req) {
    return req.kullanici ? req.kullanici.yetki : null;
}

function adminMi(req) {
    return yetkiSeviyesi(req) === "admin";
}

function yoneticiMi(req) {
    const seviye = yetkiSeviyesi(req);
    return seviye === "admin" || seviye === "moderator";
}

module.exports = {
    YETKI_SEVIYELERI,
    YETKI_ADLARI,
    TEMEL_ROLLER,
    TEMEL_ROL_IDLERI,
    adminMi,
    yoneticiMi
};
