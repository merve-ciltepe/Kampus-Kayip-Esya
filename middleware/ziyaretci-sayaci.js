const { Op } = require("sequelize");
const ziyaret = require("../models/ziyaret");
const { gunBaslangici } = require("../helpers/veri-yardimci");

const ONBELLEK_SURESI = 30 * 1000;
const BIR_SAAT = 60 * 60 * 1000;

const SAYILMAYAN_ADRESLER = ["/sitemap.xml", "/robots.txt", "/favicon.ico"];
const SAYILMAYAN_ONEKLER = ["/static", "/admin"];

let onbellek = null;

function ziyaretAraligiSaat() {
    const saat = Number(process.env.ZIYARET_ARALIGI_SAAT);
    return saat > 0 ? saat : 3;
}

function sayilacakMi(req) {
    if (req.method !== "GET") {
        return false;
    }
    if (SAYILMAYAN_ADRESLER.includes(req.path)) {
        return false;
    }
    const onekliMi = SAYILMAYAN_ONEKLER.some((onek) => req.path === onek || req.path.startsWith(onek + "/"));
    return !onekliMi;
}

function ipDuzelt(ip) {
    if (typeof ip !== "string" || ip === "") {
        return null;
    }
    if (ip === "::1") {
        return "127.0.0.1";
    }
    if (ip.startsWith("::ffff:")) {
        return ip.slice(7);
    }
    return ip.slice(0, 45);
}

async function sayilariHesapla() {
    return {
        bugun: await ziyaret.count({ where: { ziyaretZamani: { [Op.gte]: gunBaslangici(0) } } }),
        toplam: await ziyaret.count()
    };
}

async function onbellektenSayilar() {
    const simdi = Date.now();
    if (onbellek === null || simdi - onbellek.zaman > ONBELLEK_SURESI) {
        onbellek = { zaman: simdi, sayilar: await sayilariHesapla() };
    }
    return onbellek.sayilar;
}

async function ziyaretciSayaci(req, res, next) {
    try {
        const ip = ipDuzelt(req.ip);
        if (ip && sayilacakMi(req)) {
            const sinir = new Date(Date.now() - ziyaretAraligiSaat() * BIR_SAAT);
            const sonZiyaret = await ziyaret.findOne({
                where: { ip: ip, ziyaretZamani: { [Op.gte]: sinir } },
                attributes: ["id"]
            });
            if (!sonZiyaret) {
                await ziyaret.create({ ip: ip, ziyaretZamani: new Date() });
                onbellek = null;
            }
        }
        res.locals.ziyaretci = await onbellektenSayilar();
    } catch (err) {
        console.log("Ziyaretçi sayacı bu istekte atlandı:", err.message);
        res.locals.ziyaretci = null;
    }
    next();
}

module.exports = { ziyaretciSayaci, sayilariHesapla, ziyaretAraligiSaat };
