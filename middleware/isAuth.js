module.exports = (req, res, next) => {
    if (!req.kullanici) {
        req.session.message = { text: "Bu sayfa için giriş yapmalısınız", class: "warning" };
        const adres = "/auth/giris?url=" + encodeURIComponent(req.originalUrl);
        return req.session.save((err) => {
            if (err) {
                return next(err);
            }
            res.redirect(adres);
        });
    }
    next();
};
