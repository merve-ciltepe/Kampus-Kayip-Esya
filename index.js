require("dotenv").config({ quiet: true });

const express = require("express");
const path = require("path");

const db = require("./data/db");
require("./models/iliskiler");

const veriTasi = require("./data/veri-tasima");
const dummydata = require("./models/dummy-data");

const userRouter = require("./routes/user");
const adminRouter = require("./routes/admin");
const authRouter = require("./routes/auth");

const cookieParser = require("cookie-parser");
const sessionAyar = require("./middleware/session-ayar");
const kullaniciYukle = require("./middleware/kullanici-yukle");
const locals = require("./middleware/locals");
const { ziyaretciSayaci } = require("./middleware/ziyaretci-sayaci");
const { onlineSayaci } = require("./middleware/online-sayaci");
const { csrfGenel } = require("./middleware/csrf");

const app = express();

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use((req, res, next) => {
    const zaman = new Date().toLocaleTimeString("tr-TR");
    console.log(`[${zaman}] ${req.method} ${req.url}`);
    next();
});

app.use("/static", express.static(path.join(__dirname, "public")));

app.use(express.urlencoded({ extended: false }));

app.use(cookieParser());

app.use(sessionAyar);

app.use(kullaniciYukle);

app.use(ziyaretciSayaci);

app.use(onlineSayaci);

app.use(locals);

app.use(csrfGenel);

app.use("/admin", adminRouter);
app.use("/auth", authRouter);
app.use("/", userRouter);

app.use((req, res) => {
    res.status(404).render("error/404", { title: "Sayfa Bulunamadı" });
});

app.use((err, req, res, next) => {
    if (typeof req.csrfToken === "function") {
        res.locals.csrfToken = req.csrfToken();
    }
    if (err.code === "EBADCSRFTOKEN") {
        console.log(`CSRF reddedildi: ${req.method} ${req.originalUrl}`);
        return res.status(403).render("error/403", {
            title: "Form Geçersiz",
            baslik: "Form geçersiz",
            aciklama: "Formun süresi dolmuş ya da form geçersiz. Sayfayı yenileyip tekrar deneyin."
        });
    }
    console.error("HATA:", err);
    res.status(500).render("error/500", { title: "Sunucu Hatası" });
});

async function baslat() {
    try {
        await db.connect();

        
        await veriTasi();

        await db.sync({ alter: true });

        await dummydata();

        const port = Number(process.env.PORT) || 3000;


        const sunucu = app.listen(port);

        sunucu.on("listening", () => {
            console.log("Sunucu çalışıyor: http://localhost:" + port);
        });

        sunucu.on("error", (err) => {
            console.error("--------------------------------------------------------");
            if (err.code === "EADDRINUSE") {
                console.error("SUNUCU BAŞLATILAMADI: " + port + " portu kullanımda.");
                console.error("Açık kalmış başka bir sunucu olabilir (ör. başka bir terminaldeki 'npm run dev');");
                console.error("onu kapatıp (Ctrl+C) tekrar deneyin.");
                console.error("Portu kullanan süreci bulmak için (PowerShell): Get-NetTCPConnection -LocalPort " + port + " -State Listen");
            } else {
                console.error("SUNUCU BAŞLATILAMADI:", err.message);
            }
            console.error("--------------------------------------------------------");
            process.exit(1);
        });
    } catch (err) {
        console.error("--------------------------------------------------------");
        console.error("VERİTABANI HATASI: sunucu başlatılmadı!");
        console.error("Kontrol et:");
        console.error("  1) MySQL servisi çalışıyor mu? (Windows Hizmetler / services.msc)");
        console.error("  2) .env dosyasındaki DB_USER ve DB_PASSWORD doğru mu?");
        console.error("  3) Veritabanı oluşturuldu mu? (npm run db:olustur)");
        console.error("Hata ayrıntısı:", err.message);
        console.error("--------------------------------------------------------");
    }
}

baslat();
