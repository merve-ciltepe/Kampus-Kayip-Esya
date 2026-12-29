require("dotenv").config({ quiet: true });

const mysql = require("mysql2/promise");

async function veritabaniOlustur() {
    try {
        const baglanti = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            allowPublicKeyRetrieval: true
        });

        await baglanti.query(
            "CREATE DATABASE IF NOT EXISTS `" + process.env.DB_NAME + "` " +
            "CHARACTER SET utf8mb4 COLLATE utf8mb4_turkish_ci"
        );

        console.log(`"${process.env.DB_NAME}" veritabanı hazır.`);
        await baglanti.end();
    } catch (err) {
        console.error("Veritabanı oluşturulamadı!");
        console.error("MySQL servisi çalışıyor mu ve .env dosyasındaki kullanıcı adı/şifre doğru mu kontrol et.");
        console.error("Ayrıntı:", err.message);
    }
}

veritabaniOlustur();
