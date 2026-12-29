const { DataTypes } = require("sequelize");
const db = require("../data/db");

const konum = db.define("konum", {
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

module.exports = konum;
