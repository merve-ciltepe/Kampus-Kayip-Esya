const { DataTypes } = require("sequelize");
const db = require("../data/db");
const { YETKI_SEVIYELERI } = require("../helpers/yetki");

const rol = db.define("rol", {
    ad: {
        type: DataTypes.STRING(50),
        allowNull: false,
        validate: {
            notNull: { msg: "Rol adı boş olamaz." },
            notEmpty: { msg: "Rol adı boş olamaz." },
            len: { args: [2, 50], msg: "Rol adı 2 ile 50 karakter arasında olmalı." }
        }
    },
    yetkiSeviyesi: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: "uye",
        validate: {
            isIn: { args: [YETKI_SEVIYELERI], msg: "Yetki seviyesi \"admin\", \"moderator\" ya da \"uye\" olmalı." }
        }
    },
    aciklama: {
        type: DataTypes.STRING(255),
        allowNull: true,
        validate: {
            len: { args: [0, 255], msg: "Açıklama en fazla 255 karakter olabilir." }
        }
    }
}, {
    timestamps: true,
    indexes: [
        { unique: true, fields: ["ad"] }
    ]
});

module.exports = rol;
