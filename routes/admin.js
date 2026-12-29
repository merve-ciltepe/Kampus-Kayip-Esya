const express = require("express");
const router = express.Router();

const adminController = require("../controller/admin");
const yonetimController = require("../controller/kullanici-yonetimi");
const isModerator = require("../middleware/isModerator");
const isAdmin = require("../middleware/isAdmin");
const { fotograflariYukle, kapakResmiYukle, galeriResimleriYukle } = require("../helpers/resim-yukle");
const { csrfDosyali } = require("../middleware/csrf");

router.use(isModerator);

router.get("/", adminController.dashboard);
router.get("/ilanlar", adminController.ilanlar);
router.post("/ilanlar/:id/onayla", adminController.ilanOnayla);
router.post("/ilanlar/:id/onay-kaldir", adminController.ilanOnayKaldir);
router.get("/ilanlar/:id/duzenle", adminController.ilanDuzenle);
router.post("/ilanlar/:id/duzenle", fotograflariYukle, csrfDosyali, adminController.ilanGuncelle);
router.get("/talepler", adminController.talepler);
router.get("/talepler/:id", adminController.talepDetay);
router.post("/talepler/:id/onayla", adminController.talepOnayla);
router.post("/talepler/:id/reddet", adminController.talepReddet);
router.post("/talepler/:id/teslim", adminController.talepTeslim);
router.get("/sorular", adminController.sorular);
router.post("/sorular/:id/sil", adminController.soruSil);

router.post("/ilanlar/:id/sil", isAdmin, adminController.ilanSil);

router.get("/duyurular", isAdmin, adminController.duyurular);
router.get("/duyuru-ekle", isAdmin, adminController.duyuruEkle);
router.post("/duyuru-ekle", isAdmin, kapakResmiYukle, csrfDosyali, adminController.duyuruEkleKaydet);
router.get("/duyurular/:id/duzenle", isAdmin, adminController.duyuruDuzenle);
router.post("/duyurular/:id/duzenle", isAdmin, kapakResmiYukle, csrfDosyali, adminController.duyuruGuncelle);
router.post("/duyurular/:id/aktiflik", isAdmin, adminController.duyuruAktiflik);
router.post("/duyurular/:id/sil", isAdmin, adminController.duyuruSil);

router.get("/galeri", isAdmin, adminController.galeri);
router.post("/galeri", isAdmin, galeriResimleriYukle, csrfDosyali, adminController.galeriYukle);
router.post("/galeri/:id/baslik", isAdmin, adminController.galeriBaslik);
router.post("/galeri/:id/sil", isAdmin, adminController.galeriSil);

router.get("/kullanicilar", isAdmin, yonetimController.kullanicilar);
router.get("/kullanicilar/ekle", isAdmin, yonetimController.kullaniciEkle);
router.post("/kullanicilar/ekle", isAdmin, yonetimController.kullaniciEkleKaydet);
router.get("/kullanicilar/:id/duzenle", isAdmin, yonetimController.kullaniciDuzenle);
router.post("/kullanicilar/:id/duzenle", isAdmin, yonetimController.kullaniciGuncelle);
router.post("/kullanicilar/:id/onayla", isAdmin, yonetimController.kullaniciOnayla);
router.post("/kullanicilar/:id/onay-kaldir", isAdmin, yonetimController.kullaniciOnayKaldir);
router.post("/kullanicilar/:id/sil", isAdmin, yonetimController.kullaniciSil);

router.get("/roller", isAdmin, yonetimController.roller);
router.get("/roller/ekle", isAdmin, yonetimController.rolEkle);
router.post("/roller/ekle", isAdmin, yonetimController.rolEkleKaydet);
router.get("/roller/:id/duzenle", isAdmin, yonetimController.rolDuzenle);
router.post("/roller/:id/duzenle", isAdmin, yonetimController.rolGuncelle);
router.post("/roller/:id/sil", isAdmin, yonetimController.rolSil);

module.exports = router;
