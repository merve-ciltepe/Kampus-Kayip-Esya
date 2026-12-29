const { siteHaritasiVerisi, siteAdresi } = require("../helpers/site-haritasi");
const { ziyaretAraligiSaat } = require("../middleware/ziyaretci-sayaci");

const SITE_NS = "urn:kampus-kayip-esya:sitemap";

function xmlKacis(metin) {
    return String(metin)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

function urlBlogu(bolum, kayit) {
    let blok = "  <url>\n";
    blok += "    <loc>" + xmlKacis(siteAdresi() + kayit.adres) + "</loc>\n";
    if (kayit.guncelleme) {
        blok += "    <lastmod>" + new Date(kayit.guncelleme).toISOString() + "</lastmod>\n";
    }
    blok += "    <site:bolum>" + xmlKacis(bolum) + "</site:bolum>\n";
    blok += "    <site:baslik>" + xmlKacis(kayit.baslik) + "</site:baslik>\n";
    blok += "  </url>\n";
    return blok;
}

exports.sitemapXml = async (req, res, next) => {
    try {
        const veri = await siteHaritasiVerisi();

        let xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n";
        xml += "<?xml-stylesheet type=\"text/xsl\" href=\"/static/sitemap.xsl\"?>\n";
        xml += "<?xml-stylesheet type=\"text/css\" href=\"/static/css/sitemap-xml.css\"?>\n";
        xml += "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\" xmlns:site=\"" + SITE_NS + "\"\n";
        xml += "        xmlns:xsi=\"http://www.w3.org/2001/XMLSchema-instance\"\n";
        xml += "        xsi:schemaLocation=\"http://www.sitemaps.org/schemas/sitemap/0.9 http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd "
            + SITE_NS + " " + siteAdresi() + "/static/sitemap-ek.xsd\">\n";
        veri.sayfalar.forEach((kayit) => {
            xml += urlBlogu("Sayfalar", kayit);
        });
        veri.kategoriler.forEach((kayit) => {
            xml += urlBlogu("Kategoriler", kayit);
        });
        veri.ilanlar.forEach((kayit) => {
            xml += urlBlogu("İlanlar", kayit);
        });
        veri.duyurular.forEach((kayit) => {
            xml += urlBlogu("Duyurular", kayit);
        });
        xml += "</urlset>\n";

        res.type("application/xml");
        res.send(xml);
    } catch (err) {
        return next(err);
    }
};

exports.robotsTxt = (req, res) => {
    const satirlar = [
        "User-agent: *",
        "Allow: /",
        "Disallow: /admin",
        "Disallow: /auth",
        "Disallow: /profil",
        "Disallow: /ilan-ekle",
        "",
        "Sitemap: " + siteAdresi() + "/sitemap.xml"
    ];
    res.type("text/plain");
    res.send(satirlar.join("\n") + "\n");
};

exports.siteHaritasi = async (req, res, next) => {
    try {
        const veri = await siteHaritasiVerisi();
        res.render("user/site-haritasi", {
            title: "Site Haritası",
            sayfalar: veri.sayfalar,
            kategoriler: veri.kategoriler,
            ilanlar: veri.ilanlar,
            duyurular: veri.duyurular
        });
    } catch (err) {
        return next(err);
    }
};

exports.cerezPolitikasi = (req, res) => {
    res.render("user/cerez-politikasi", {
        title: "Çerez Politikası",
        ziyaretAraligiSaat: ziyaretAraligiSaat()
    });
};
