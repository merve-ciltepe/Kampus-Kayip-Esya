const { Sequelize } = require("sequelize");

const db = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
        host: process.env.DB_HOST,
        dialect: "mysql",
        logging: false,

        dialectOptions: {
            allowPublicKeyRetrieval: true
        }
    }
);

async function connect() {
    await db.authenticate();
    console.log("Veri tabanına bağlandı");
}

db.connect = connect;

module.exports = db;
