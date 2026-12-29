const BES_DAKIKA = 5 * 60 * 1000;

const onlineZiyaretciler = new Map();

function eskileriTemizle() {
    const sinir = Date.now() - BES_DAKIKA;
    onlineZiyaretciler.forEach((bilgi, kimlik) => {
        if (bilgi.sonGorulme < sinir) {
            onlineZiyaretciler.delete(kimlik);
        }
    });
}

function onlineSayilari() {
    eskileriTemizle();
    let girisYapmis = 0;
    onlineZiyaretciler.forEach((bilgi) => {
        if (bilgi.girisYapti) {
            girisYapmis++;
        }
    });
    return {
        toplam: onlineZiyaretciler.size,
        girisYapmis: girisYapmis,
        misafir: onlineZiyaretciler.size - girisYapmis
    };
}

function onlinedenCikar(sessionNo) {
    onlineZiyaretciler.delete(sessionNo);
}

function onlineSayaci(req, res, next) {
    if (req.sessionID) {
        onlineZiyaretciler.set(req.sessionID, {
            sonGorulme: Date.now(),
            girisYapti: Boolean(req.kullanici)
        });
    }
    res.locals.online = onlineSayilari();
    next();
}

module.exports = { onlineSayaci, onlineSayilari, onlinedenCikar };
