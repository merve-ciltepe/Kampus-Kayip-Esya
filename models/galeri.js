const { DataTypes } = require("sequelize");
const db = require("../data/db");

const galeri = db.define("galeri", {
    baslik: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
            notNull: { msg: "Başlık boş olamaz." },
            notEmpty: { msg: "Başlık boş olamaz." },
            len: { args: [0, 150], msg: "Başlık en fazla 150 karakter olabilir." }
        }
    },
    resim: {
        type: DataTypes.STRING,
        allowNull: false
    },
    tarih: {
        type: DataTypes.DATEONLY,
        allowNull: false
    }
}, {
    timestamps: true
});

module.exports = galeri;
