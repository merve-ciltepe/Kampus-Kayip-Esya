const { DataTypes } = require("sequelize");
const db = require("../data/db");

const kullanici = db.define("kullanici", {
    adSoyad: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
            notEmpty: { msg: "Ad soyad boş bırakılamaz." },
            len: { args: [1, 100], msg: "Ad soyad en fazla 100 karakter olabilir." }
        }
    },
    email: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
            isEmail: { msg: "Geçerli bir e-posta adresi girin." },
            len: { args: [0, 255], msg: "E-posta en fazla 255 karakter olabilir." }
        }
    },
    sifre: {
        type: DataTypes.STRING(200),
        allowNull: false
    },
    onayli: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    }
}, {
    timestamps: true,
    indexes: [
        { unique: true, fields: ["email"] }
    ]
});

module.exports = kullanici;
