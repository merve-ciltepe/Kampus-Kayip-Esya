const { DataTypes } = require("sequelize");
const db = require("../data/db");
const { bugunTarihi } = require("../helpers/veri-yardimci");

const ilan = db.define("ilan", {
    baslik: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
            notNull: { msg: "Başlık boş olamaz." },
            notEmpty: { msg: "Başlık boş olamaz." },
            len: { args: [5, 100], msg: "Başlık 5 ile 100 karakter arasında olmalı." }
        }
    },
    slug: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
            notEmpty: { msg: "İlan adresi (slug) boş olamaz." }
        }
    },
    aciklama: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: {
            notNull: { msg: "Açıklama boş olamaz." },
            notEmpty: { msg: "Açıklama boş olamaz." },
            len: { args: [0, 2000], msg: "Açıklama en fazla 2000 karakter olabilir." }
        }
    },
    tur: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
            notNull: { msg: "İlan türünü seçin." },
            isIn: { args: [["Kayıp", "Bulundu"]], msg: "İlan türü \"Kayıp\" ya da \"Bulundu\" olmalı." }
        }
    },
    tarih: {
        type: DataTypes.DATEONLY,
        allowNull: false,
        validate: {
            notNull: { msg: "Tarih seçin." },
            isDate: { msg: "Geçerli bir tarih girin." },
            gelecekteOlamaz(deger) {
                if (String(deger) > bugunTarihi()) {
                    throw new Error("Tarih bugünden sonra olamaz.");
                }
            }
        }
    },
    durum: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "Aktif",
        validate: {
            isIn: { args: [["Aktif", "Teslim Edildi"]], msg: "Durum \"Aktif\" ya da \"Teslim Edildi\" olmalı." }
        }
    },
    onaylandi: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    },
    gizliDetay: {
        type: DataTypes.TEXT,
        allowNull: true,
        validate: {
            len: { args: [0, 1000], msg: "Gizli detay en fazla 1000 karakter olabilir." }
        }
    }
}, {
    timestamps: true,
    indexes: [
        { unique: true, fields: ["slug"] }
    ]
});

module.exports = ilan;
