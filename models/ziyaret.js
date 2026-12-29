const { DataTypes } = require("sequelize");
const db = require("../data/db");

const ziyaret = db.define("ziyaret", {
    ip: {
        type: DataTypes.STRING(45),
        allowNull: false
    },
    ziyaretZamani: {
        type: DataTypes.DATE,
        allowNull: false
    }
}, {
    timestamps: false,
    indexes: [
        { fields: ["ip", "ziyaretZamani"] },
        { fields: ["ziyaretZamani"] }
    ]
});

module.exports = ziyaret;
