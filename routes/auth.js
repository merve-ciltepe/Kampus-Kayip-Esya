const express = require("express");
const router = express.Router();

const authController = require("../controller/auth");

router.get("/giris", authController.girisSayfasi);
router.post("/giris", authController.girisYap);

router.get("/kayit", authController.kayitSayfasi);
router.post("/kayit", authController.kayitOl);

router.post("/cikis", authController.cikisYap);

module.exports = router;
