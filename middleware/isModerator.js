const isAuth = require("./isAuth");
const { yoneticiMi } = require("../helpers/yetki");

module.exports = (req, res, next) => {
    if (!req.kullanici) {
        return isAuth(req, res, next);
    }
    if (!yoneticiMi(req)) {
        return res.status(403).render("error/403", { title: "Yetkiniz Yok" });
    }
    next();
};
