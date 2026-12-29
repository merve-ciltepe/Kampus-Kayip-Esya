const { DataTypes } = require("sequelize");
const db = require("../data/db");
const { htmlTemizle } = require("../helpers/veri-yardimci");

const duyuru = db.define("duyuru", {
    baslik: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
            notNull: { msg: "Başlık boş olamaz." },
            notEmpty: { msg: "Başlık boş olamaz." },
            len: { args: [5, 150], msg: "Başlık 5 ile 150 karakter arasında olmalı." }
        }
    },
    slug: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
            notEmpty: { msg: "Duyuru adresi (slug) boş olamaz." }
        }
    },
    icerik: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: {
            notNull: { msg: "İçerik boş olamaz." },
            yaziOlmali(deger) {
                if (htmlTemizle(deger) === "") {
                    throw new Error("İçerik boş olamaz.");
                }
            }
        }
    },
    kapakResmi: {
        type: DataTypes.STRING,
        allowNull: true
    },
    tarih: {
        type: DataTypes.DATEONLY,
        allowNull: false
    },
    aktif: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
    }
}, {
    timestamps: true,
    indexes: [
        { unique: true, fields: ["slug"] }
    ]
});

module.exports = duyuru;
