const express = require("express");
const router = express.Router();

const userController = require("../controller/user");
const siteController = require("../controller/site");
const talepController = require("../controller/talep");
const isAuth = require("../middleware/isAuth");
const { fotograflariYukle } = require("../helpers/resim-yukle");
const { csrfDosyali } = require("../middleware/csrf");

router.get("/", userController.anaSayfa);
router.get("/ilanlar", userController.ilanlar);
router.get("/ilan/:slug", userController.ilanDetay);
router.get("/duyurular", userController.duyurular);
router.get("/duyuru/:slug", userController.duyuruDetay);
router.get("/galeri", userController.galeri);

router.get("/sitemap.xml", siteController.sitemapXml);
router.get("/robots.txt", siteController.robotsTxt);
router.get("/site-haritasi", siteController.siteHaritasi);
router.get("/cerez-politikasi", siteController.cerezPolitikasi);

router.get("/ilan-ekle", isAuth, userController.ilanEkle);
router.get("/profil", isAuth, userController.profil);
router.get("/profil/ilanlarim", isAuth, userController.ilanlarim);
router.get("/profil/taleplerim", isAuth, userController.taleplerim);

router.post("/ilan-ekle", isAuth, fotograflariYukle, csrfDosyali, userController.ilanEkleKaydet);

router.get("/profil/ilan/:id/duzenle", isAuth, userController.ilanDuzenle);
router.post("/profil/ilan/:id/duzenle", isAuth, fotograflariYukle, csrfDosyali, userController.ilanGuncelle);
router.post("/profil/ilan/:id/sil", isAuth, userController.ilanSil);

router.post("/ilan/:slug/soru", isAuth, userController.soruSor);
router.post("/soru/:id/cevap", isAuth, userController.cevapVer);
router.post("/soru/:id/sil", isAuth, userController.soruSil);

router.get("/ilan/:slug/talep", isAuth, talepController.talepFormu);
router.post("/ilan/:slug/talep", isAuth, talepController.talepKaydet);
router.post("/profil/talep/:id/geri-cek", isAuth, talepController.talepGeriCek);

module.exports = router;
