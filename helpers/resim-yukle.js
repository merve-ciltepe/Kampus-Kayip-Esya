const multer = require("multer");
const path = require("path");
const fs = require("fs");

const MAKS_FOTOGRAF = 5;
const MAKS_GALERI = 10;
const MAKS_BOYUT = 5 * 1024 * 1024;

const UPLOADS = path.join(__dirname, "..", "public", "uploads");

const KLASORLER = ["ilanlar", "duyurular", "galeri"];

KLASORLER.forEach((klasor) => {
    fs.mkdirSync(path.join(UPLOADS, klasor), { recursive: true });
});

function dosyaAdresi(klasor, dosyaAdi) {
    return "/static/uploads/" + klasor + "/" + dosyaAdi;
}

const IZINLI_UZANTILAR = [".jpg", ".jpeg", ".png", ".webp"];
const IZINLI_TURLER = ["image/jpeg", "image/png", "image/webp"];

function fileFilter(req, file, cb) {
    const uzanti = path.extname(file.originalname).toLowerCase();
    if (IZINLI_UZANTILAR.includes(uzanti) && IZINLI_TURLER.includes(file.mimetype)) {
        cb(null, true);
    } else {
        const hata = new Error("Yanlış dosya türü");
        hata.code = "YANLIS_TUR";
        cb(hata);
    }
}

function yukleyiciOlustur(klasor, alanAdi, maksDosya) {
    const storage = multer.diskStorage({
        destination: (req, file, cb) => {
            cb(null, path.join(UPLOADS, klasor));
        },
        filename: (req, file, cb) => {
            const uzanti = path.extname(file.originalname).toLowerCase();
            const ad = Date.now() + "-" + Math.round(Math.random() * 1000000000) + uzanti;
            cb(null, ad);
        }
    });

    const upload = multer({
        storage: storage,
        fileFilter: fileFilter,
        limits: {
            fileSize: MAKS_BOYUT,
            files: maksDosya
        }
    });

    const hataMesajlari = {
        LIMIT_FILE_SIZE: "Seçilen dosyalardan biri çok büyük. Her dosya en fazla 5 MB olabilir.",
        LIMIT_FILE_COUNT: "En fazla " + maksDosya + " dosya yükleyebilirsiniz.",
        LIMIT_UNEXPECTED_FILE: "En fazla " + maksDosya + " dosya yükleyebilirsiniz.",
        YANLIS_TUR: "Sadece JPG, JPEG, PNG ve WEBP dosyaları yüklenebilir."
    };

    return (req, res, next) => {
        upload.array(alanAdi, maksDosya)(req, res, (err) => {
            if (!req.files) {
                req.files = [];
            }
            if (!req.body) {
                req.body = {};
            }
            if (err) {
                const mesaj = hataMesajlari[err.code];
                if (!mesaj) {
                    return next(err);
                }
                req.files = [];
                req.yuklemeHatasi = mesaj;
            }
            next();
        });
    };
}

const fotograflariYukle = yukleyiciOlustur("ilanlar", "fotograflar", MAKS_FOTOGRAF);
const kapakResmiYukle = yukleyiciOlustur("duyurular", "kapakResmi", 1);
const galeriResimleriYukle = yukleyiciOlustur("galeri", "resimler", MAKS_GALERI);

function yuklenenleriSil(dosyalar) {
    (dosyalar || []).forEach((file) => {
        fs.unlink(file.path, (err) => {
            if (err) console.error("Dosya silinemedi:", err.message);
        });
    });
}

function dosyayiSil(adres) {
    if (!adres) {
        return;
    }
    const klasor = KLASORLER.find((k) => adres.startsWith(dosyaAdresi(k, "")));
    if (!klasor) {
        return;
    }
    const tamYol = path.join(UPLOADS, klasor, path.basename(adres));
    fs.unlink(tamYol, (err) => {
        if (err && err.code !== "ENOENT") console.error("Dosya silinemedi:", err.message);
    });
}

module.exports = {
    MAKS_FOTOGRAF,
    fotograflariYukle,
    kapakResmiYukle,
    galeriResimleriYukle,
    dosyaAdresi,
    yuklenenleriSil,
    dosyayiSil
};
