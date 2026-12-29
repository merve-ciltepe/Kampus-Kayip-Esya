const { DataTypes } = require("sequelize");
const db = require("../data/db");

const soru = db.define("soru", {
    soru: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: {
            notNull: { msg: "Soru boş olamaz." },
            len: { args: [5, 500], msg: "Soru 5 ile 500 karakter arasında olmalı." }
        }
    },
    cevap: {
        type: DataTypes.TEXT,
        allowNull: true,
        validate: {
            len: { args: [1, 1000], msg: "Cevap 1 ile 1000 karakter arasında olmalı." }
        }
    },
    tarih: {
        type: DataTypes.DATEONLY,
        allowNull: false
    }
}, {
    timestamps: true
});

module.exports = soru;
