const kategori = require("./kategori");
const konum = require("./konum");
const kullanici = require("./kullanici");
const ilan = require("./ilan");
const ilanFotograf = require("./ilan-fotograf");
const soru = require("./soru");
const talep = require("./talep");
const rol = require("./rol");

kategori.hasMany(ilan, {
    foreignKey: { name: "kategoriId", allowNull: false },
    onDelete: "RESTRICT",
    onUpdate: "CASCADE"
});
ilan.belongsTo(kategori, {
    foreignKey: { name: "kategoriId", allowNull: false },
    onDelete: "RESTRICT",
    onUpdate: "CASCADE"
});

konum.hasMany(ilan, {
    foreignKey: { name: "konumId", allowNull: false },
    onDelete: "RESTRICT",
    onUpdate: "CASCADE"
});
ilan.belongsTo(konum, {
    foreignKey: { name: "konumId", allowNull: false },
    onDelete: "RESTRICT",
    onUpdate: "CASCADE"
});

kullanici.hasMany(ilan, {
    foreignKey: { name: "kullaniciId", allowNull: false },
    onDelete: "RESTRICT",
    onUpdate: "CASCADE"
});
ilan.belongsTo(kullanici, {
    foreignKey: { name: "kullaniciId", allowNull: false },
    onDelete: "RESTRICT",
    onUpdate: "CASCADE"
});

ilan.hasMany(ilanFotograf, {
    as: "fotograflar",
    foreignKey: { name: "ilanId", allowNull: false },
    onDelete: "CASCADE",
    onUpdate: "CASCADE"
});
ilanFotograf.belongsTo(ilan, {
    foreignKey: { name: "ilanId", allowNull: false },
    onDelete: "CASCADE",
    onUpdate: "CASCADE"
});

ilan.hasMany(soru, {
    foreignKey: { name: "ilanId", allowNull: false },
    onDelete: "CASCADE",
    onUpdate: "CASCADE"
});
soru.belongsTo(ilan, {
    foreignKey: { name: "ilanId", allowNull: false },
    onDelete: "CASCADE",
    onUpdate: "CASCADE"
});

kullanici.hasMany(soru, {
    foreignKey: { name: "kullaniciId", allowNull: false },
    onDelete: "RESTRICT",
    onUpdate: "CASCADE"
});
soru.belongsTo(kullanici, {
    foreignKey: { name: "kullaniciId", allowNull: false },
    onDelete: "RESTRICT",
    onUpdate: "CASCADE"
});

ilan.hasMany(talep, {
    foreignKey: { name: "ilanId", allowNull: false },
    onDelete: "CASCADE",
    onUpdate: "CASCADE"
});
talep.belongsTo(ilan, {
    foreignKey: { name: "ilanId", allowNull: false },
    onDelete: "CASCADE",
    onUpdate: "CASCADE"
});

kullanici.hasMany(talep, {
    as: "talepler",
    foreignKey: { name: "kullaniciId", allowNull: false },
    onDelete: "RESTRICT",
    onUpdate: "CASCADE"
});
talep.belongsTo(kullanici, {
    as: "talepEden",
    foreignKey: { name: "kullaniciId", allowNull: false },
    onDelete: "RESTRICT",
    onUpdate: "CASCADE"
});

kullanici.hasMany(talep, {
    as: "incelenenTalepler",
    foreignKey: { name: "inceleyenId", allowNull: true },
    onDelete: "SET NULL",
    onUpdate: "CASCADE"
});
talep.belongsTo(kullanici, {
    as: "inceleyen",
    foreignKey: { name: "inceleyenId", allowNull: true },
    onDelete: "SET NULL",
    onUpdate: "CASCADE"
});


rol.hasMany(kullanici, {
    foreignKey: { name: "rolId", allowNull: false },
    onDelete: "RESTRICT",
    onUpdate: "CASCADE"
});
kullanici.belongsTo(rol, {
    foreignKey: { name: "rolId", allowNull: false },
    onDelete: "RESTRICT",
    onUpdate: "CASCADE"
});
