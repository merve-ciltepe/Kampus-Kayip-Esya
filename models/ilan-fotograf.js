const { DataTypes } = require("sequelize");
const db = require("../data/db");

const ilanFotograf = db.define("ilanFotograf", {

    dosyaYolu: {
        type: DataTypes.STRING,
        allowNull: false
    }
}, {
    timestamps: true
});

module.exports = ilanFotograf;
