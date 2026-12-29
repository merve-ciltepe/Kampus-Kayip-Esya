const isAuth = require("./isAuth");
const { adminMi } = require("../helpers/yetki");

module.exports = (req, res, next) => {
    if (!req.kullanici) {
        return isAuth(req, res, next);
    }
    if (!adminMi(req)) {
        return res.status(403).render("error/403", {
            title: "Yetkiniz Yok",
            aciklama: "Bu işlem sadece admin yetkisi olan hesaplara açık."
        });
    }
    next();
};
