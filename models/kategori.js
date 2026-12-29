const { DataTypes } = require("sequelize");
const db = require("../data/db");

const kategori = db.define("kategori", {
    ad: {
        type: DataTypes.STRING,
        allowNull: false
    },
    slug: {
        type: DataTypes.STRING,
        allowNull: false
    }
}, {
    timestamps: true,

    indexes: [
        { unique: true, fields: ["slug"] }
    ]
});

module.exports = kategori;
