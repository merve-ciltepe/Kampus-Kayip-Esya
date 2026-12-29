const { DataTypes } = require("sequelize");
const db = require("../data/db");

const talep = db.define("talep", {
    tarif: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: {
            notNull: { msg: "Eşyanın tarifini yazın." },
            len: { args: [20, 1000], msg: "Tarif 20 ile 1000 karakter arasında olmalı." }
        }
    },
    durum: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "Beklemede",
        validate: {
            isIn: {
                args: [["Beklemede", "Onaylandı", "Reddedildi"]],
                msg: "Talep durumu \"Beklemede\", \"Onaylandı\" ya da \"Reddedildi\" olmalı."
            }
        }
    },
    redNedeni: {
        type: DataTypes.TEXT,
        allowNull: true,
        validate: {
            len: { args: [10, 1000], msg: "Red nedeni en az 10, en fazla 1000 karakter olmalı." }
        }
    },
    incelemeTarihi: {
        type: DataTypes.DATE,
        allowNull: true
    },
    sonucGoruldu: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    }
}, {
    timestamps: true,
    
    indexes: [
        { fields: ["durum"] }
    ]
});

module.exports = talep;
