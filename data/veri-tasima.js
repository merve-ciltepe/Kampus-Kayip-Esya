const { DataTypes, QueryTypes } = require("sequelize");
const db = require("./db");
const rol = require("../models/rol");
const { rolleriEkle } = require("../models/dummy-data");
const { TEMEL_ROLLER } = require("../helpers/yetki");

async function veriTasi() {
    const qi = db.getQueryInterface();

    const tablolar = (await qi.showAllTables()).map((t) => String(t).toLowerCase());

    if (tablolar.includes("kullanicis")) {
        const sutunlar = await qi.describeTable("kullanicis");

        if (sutunlar.rol) {
            console.log("9. aşama veri taşıma başladı: kullanıcı rolleri rols tablosuna taşınıyor...");

            await rol.sync();
            await rolleriEkle();

            if (!sutunlar.rolId) {
                await qi.addColumn("kullanicis", "rolId", { type: DataTypes.INTEGER, allowNull: true });
            }

            if (!sutunlar.onayli) {
                await qi.addColumn("kullanicis", "onayli", { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false });
            }
            await db.query("UPDATE kullanicis SET onayli = true");

            await db.query("UPDATE kullanicis SET rolId = ? WHERE rol = 'admin'", { replacements: [TEMEL_ROLLER.ADMIN] });
            await db.query("UPDATE kullanicis SET rolId = ? WHERE rol <> 'admin' OR rol IS NULL", { replacements: [TEMEL_ROLLER.UYE] });

            const sonuc = await db.query("SELECT COUNT(*) AS eksik FROM kullanicis WHERE rolId IS NULL", { type: QueryTypes.SELECT });
            if (Number(sonuc[0].eksik) > 0) {
                throw new Error(sonuc[0].eksik + " kullanıcının rolü taşınamadı; eski 'rol' sütunu silinmedi.");
            }

            await qi.removeColumn("kullanicis", "rol");
            console.log("9. aşama veri taşıma: roller taşındı, mevcut kullanıcılar onaylı yapıldı, eski 'rol' sütunu kaldırıldı.");
        }

        const guncelSutunlar = await qi.describeTable("kullanicis");
        if (guncelSutunlar.rolId && guncelSutunlar.rolId.allowNull) {
            const bos = await db.query("SELECT COUNT(*) AS eksik FROM kullanicis WHERE rolId IS NULL", { type: QueryTypes.SELECT });
            if (Number(bos[0].eksik) === 0) {
                await db.query("ALTER TABLE kullanicis MODIFY rolId INT NOT NULL");
                console.log("9. aşama veri taşıma: kullanicis.rolId sütunu NOT NULL yapıldı.");
            }
        }
    }

    if (tablolar.includes("ziyarets")) {
        const sutunlar = await qi.describeTable("ziyarets");
        if (sutunlar.ziyaretciKimlik) {
            await qi.dropTable("ziyarets");
            console.log("9. aşama veri taşıma: eski (cookie tabanlı) ziyaret tablosu kaldırıldı; IP tabanlı sayaç sıfırdan başlıyor.");
        }
    }
}

module.exports = veriTasi;
