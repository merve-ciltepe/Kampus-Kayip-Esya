const bcrypt = require("bcrypt");
const { Op } = require("sequelize");

const kategori = require("./kategori");
const konum = require("./konum");
const kullanici = require("./kullanici");
const ilan = require("./ilan");
const ilanFotograf = require("./ilan-fotograf");
const soru = require("./soru");
const duyuru = require("./duyuru");
const galeri = require("./galeri");
const talep = require("./talep");
const rol = require("./rol");
const { TEMEL_ROLLER } = require("../helpers/yetki");


async function rolleriEkle() {
    const rolSayisi = await rol.count();
    if (rolSayisi == 0) {
        await rol.bulkCreate([
            { id: TEMEL_ROLLER.ADMIN, ad: "Admin", yetkiSeviyesi: "admin", aciklama: "Güvenlik ofisi yöneticisi: bütün yetkiler (kullanıcı, rol, duyuru, galeri yönetimi dahil)." },
            { id: TEMEL_ROLLER.MODERATOR, ad: "Moderatör", yetkiSeviyesi: "moderator", aciklama: "Güvenlik ofisi personeli: ilanları onaylar ve düzenler, talepleri inceler, soruları siler." },
            { id: TEMEL_ROLLER.UYE, ad: "Üye", yetkiSeviyesi: "uye", aciklama: "Kampüs öğrencisi ya da çalışanı: ilan açar, soru sorar, talep oluşturur." }
        ], { validate: true });
        console.log("Temel roller eklendi.");
    }
}

async function populate() {


    await rolleriEkle();

    const kategoriSayisi = await kategori.count();
    if (kategoriSayisi == 0) {
        await kategori.bulkCreate([
            { id: 1, ad: "Elektronik", slug: "elektronik" },
            { id: 2, ad: "Kimlik/Kart", slug: "kimlik-kart" },
            { id: 3, ad: "Anahtar", slug: "anahtar" },
            { id: 4, ad: "Cüzdan/Çanta", slug: "cuzdan-canta" },
            { id: 5, ad: "Kıyafet/Aksesuar", slug: "kiyafet-aksesuar" },
            { id: 6, ad: "Kitap/Kırtasiye", slug: "kitap-kirtasiye" },
            { id: 7, ad: "Diğer", slug: "diger" }
        ]);
        console.log("Örnek kategoriler eklendi.");
    }

    const konumSayisi = await konum.count();
    if (konumSayisi == 0) {
        await konum.bulkCreate([
            { id: 1, ad: "Kütüphane", slug: "kutuphane" },
            { id: 2, ad: "Yemekhane", slug: "yemekhane" },
            { id: 3, ad: "A Blok", slug: "a-blok" },
            { id: 4, ad: "B Blok", slug: "b-blok" },
            { id: 5, ad: "Spor Salonu", slug: "spor-salonu" },
            { id: 6, ad: "Otopark", slug: "otopark" },
            { id: 7, ad: "Kantin", slug: "kantin" }
        ]);
        console.log("Örnek konumlar eklendi.");
    }

    const kullaniciSayisi = await kullanici.count();
    if (kullaniciSayisi == 0) {
        await kullanici.bulkCreate([
            { id: 1, adSoyad: "Güvenlik Ofisi", email: "guvenlik@kampus.edu.tr", rolId: TEMEL_ROLLER.ADMIN, onayli: true, sifre: await bcrypt.hash("Admin123!", 10) },
            { id: 2, adSoyad: "Ayşe Kaya", email: "ayse.kaya@kampus.edu.tr", rolId: TEMEL_ROLLER.UYE, onayli: true, sifre: await bcrypt.hash("Uye123!", 10) },
            { id: 3, adSoyad: "Mehmet Demir", email: "mehmet.demir@kampus.edu.tr", rolId: TEMEL_ROLLER.UYE, onayli: true, sifre: await bcrypt.hash("Uye123!", 10) },
            { id: 4, adSoyad: "Zeynep Yıldız", email: "zeynep.yildiz@kampus.edu.tr", rolId: TEMEL_ROLLER.UYE, onayli: true, sifre: await bcrypt.hash("Uye123!", 10) }
        ]);
        console.log("Örnek kullanıcılar eklendi.");
    }

    const sifresizler = await kullanici.findAll({
        where: {
            [Op.or]: [{ sifre: null }, { sifre: "" }]
        }
    });
    for (const k of sifresizler) {
        const varsayilanSifre = k.rolId === TEMEL_ROLLER.ADMIN ? "Admin123!" : "Uye123!";
        k.sifre = await bcrypt.hash(varsayilanSifre, 10);
        await k.save();
    }
    if (sifresizler.length > 0) {
        console.log(sifresizler.length + " kullanıcıya varsayılan şifre atandı.");
    }

    
    const demoHesaplar = [
        { adSoyad: "Can Öztürk", email: "moderator@kampus.edu.tr", rolId: TEMEL_ROLLER.MODERATOR, onayli: true, sifre: "Moderator123!" },
        { adSoyad: "Elif Şahin", email: "onay.bekleyen@kampus.edu.tr", rolId: TEMEL_ROLLER.UYE, onayli: false, sifre: "Uye123!" }
    ];
    for (const hesap of demoHesaplar) {
        const varMi = await kullanici.findOne({ where: { email: hesap.email }, attributes: ["id"] });
        if (!varMi) {
            hesap.sifre = await bcrypt.hash(hesap.sifre, 10);
            await kullanici.create(hesap);
            console.log("Demo hesap eklendi: " + hesap.email);
        }
    }

  
    const ilanSayisi = await ilan.count();
    if (ilanSayisi == 0) {
        await ilan.bulkCreate([
            {
                id: 1,
                baslik: "Siyah Casio saat",
                slug: "siyah-casio-saat",
                aciklama: "Kütüphane 2. kattaki sessiz çalışma alanında, cam kenarındaki masada bulundu. Dijital, siyah kayışlı bir kol saati. Güvenlik ofisine teslim edildi.",
                tur: "Bulundu",
                tarih: "2026-11-28",
                durum: "Aktif",
                onaylandi: true,
                gizliDetay: "Kayışın iç tarafında kalemle 'A.K.' yazıyor; saat 3 dakika ileri.",
                kategoriId: 5,
                konumId: 1,
                kullaniciId: 2
            },
            {
                id: 2,
                baslik: "Kahverengi deri cüzdan",
                slug: "kahverengi-deri-cuzdan",
                aciklama: "Öğle yemeğinden sonra yemekhanede masada unuttum. İçinde öğrenci kartım ve banka kartım vardı. Bulan olursa lütfen güvenlik ofisine bıraksın.",
                tur: "Kayıp",
                tarih: "2026-11-27",
                durum: "Aktif",
                onaylandi: true,
                gizliDetay: null,
                kategoriId: 4,
                konumId: 2,
                kullaniciId: 3
            },
            {
                id: 3,
                baslik: "Mavi anahtarlıklı ev anahtarı",
                slug: "mavi-anahtarlikli-ev-anahtari",
                aciklama: "Otoparkın giriş kısmında yerde bulundu. Mavi plastik bir anahtarlığa takılı anahtarlar.",
                tur: "Bulundu",
                tarih: "2026-11-26",
                durum: "Teslim Edildi",
                onaylandi: true,
                gizliDetay: "Anahtarlıkta 'İzmir 2019' yazılı küçük metal plaka var; halkada 3 anahtar takılı.",
                kategoriId: 3,
                konumId: 6,
                kullaniciId: 4
            },
            {
                id: 4,
                baslik: "Öğrenci kimlik kartı",
                slug: "ogrenci-kimlik-karti",
                aciklama: "A Blok zemin kattaki merdiven başında, şeffaf bir kartlık içinde bulundu.",
                tur: "Bulundu",
                tarih: "2026-11-25",
                durum: "Aktif",
                onaylandi: true,
                gizliDetay: "Kartlığın içinde 25 Kasım tarihli bir yemekhane fişi var; öğrenci numarası 2023 ile başlıyor.",
                kategoriId: 2,
                konumId: 3,
                kullaniciId: 2
            },
            {
                id: 5,
                baslik: "Beyaz kablosuz kulaklık kutusu",
                slug: "beyaz-kablosuz-kulaklik-kutusu",
                aciklama: "Basketbol antrenmanından sonra spor salonunun soyunma odasında bankın üstünde bulundu.",
                tur: "Bulundu",
                tarih: "2026-11-24",
                durum: "Aktif",
                onaylandi: true,
                gizliDetay: "Kutunun arkasında kalp şeklinde bir çıkartma var; sol kulaklık kutunun içinde yok.",
                kategoriId: 1,
                konumId: 5,
                kullaniciId: 3
            },
            {
                id: 6,
                baslik: "Siyah sırt çantası",
                slug: "siyah-sirt-cantasi",
                aciklama: "B Blok 204 numaralı derslikte ders çıkışı sıranın yanında bıraktım. İçinde laptop yok ama ders notlarım ve hesap makinem var.",
                tur: "Kayıp",
                tarih: "2026-11-22",
                durum: "Aktif",
                onaylandi: true,
                gizliDetay: null,
                kategoriId: 4,
                konumId: 4,
                kullaniciId: 4
            },
            {
                id: 7,
                baslik: "Veri Yapıları ders kitabı",
                slug: "veri-yapilari-ders-kitabi",
                aciklama: "Kütüphanenin giriş katındaki iade rafının yanında bulundu. Kütüphaneye ait değil, kişisel bir kitap.",
                tur: "Bulundu",
                tarih: "2026-11-20",
                durum: "Teslim Edildi",
                onaylandi: true,
                gizliDetay: "İlk sayfada kurşun kalemle bir telefon numarasının son dört hanesi yazılı: 4821.",
                kategoriId: 6,
                konumId: 1,
                kullaniciId: 2
            },
            {
                id: 8,
                baslik: "Gri kapüşonlu sweatshirt",
                slug: "gri-kapusonlu-sweatshirt",
                aciklama: "Spor salonundaki tribünde unuttum. Gri renkli, önünde küçük üniversite logosu olan kapüşonlu bir sweatshirt.",
                tur: "Kayıp",
                tarih: "2026-11-18",
                durum: "Aktif",
                onaylandi: true,
                gizliDetay: null,
                kategoriId: 5,
                konumId: 5,
                kullaniciId: 3
            },
            {
                id: 9,
                baslik: "Laptop şarj aleti",
                slug: "laptop-sarj-aleti",
                aciklama: "Kantinde prizin yanında takılı unutulmuş bir laptop şarj aleti bulundu.",
                tur: "Bulundu",
                tarih: "2026-11-15",
                durum: "Teslim Edildi",
                onaylandi: true,
                gizliDetay: "Kablonun adaptöre yakın kısmı siyah elektrik bandıyla sarılmış.",
                kategoriId: 1,
                konumId: 7,
                kullaniciId: 4
            },
            {
                id: 10,
                baslik: "32 GB USB bellek",
                slug: "32-gb-usb-bellek",
                aciklama: "Kütüphanedeki bilgisayarlardan birine takılı unuttum. İçinde bitirme projemin dosyaları var, bulan olursa çok sevinirim.",
                tur: "Kayıp",
                tarih: "2026-11-10",
                durum: "Aktif",
                onaylandi: true,
                gizliDetay: null,
                kategoriId: 1,
                konumId: 1,
                kullaniciId: 2
            },
            {
                id: 11,
                baslik: "Kırmızı termos",
                slug: "kirmizi-termos",
                aciklama: "Yemekhanede çay standının yanında bulundu.",
                tur: "Bulundu",
                tarih: "2026-12-02",
                durum: "Aktif",
                onaylandi: false,
                gizliDetay: "Termosun dibinde etiket makinesiyle basılmış 'Z.Y.' etiketi var.",
                kategoriId: 7,
                konumId: 2,
                kullaniciId: 3
            },
            {
                id: 12,
                baslik: "Numaralı gözlük",
                slug: "numarali-gozluk",
                aciklama: "A Blok 1. kattaki derslikte siyah bir gözlük kutusu içinde gözlüğümü unuttum.",
                tur: "Kayıp",
                tarih: "2026-12-03",
                durum: "Aktif",
                onaylandi: false,
                gizliDetay: null,
                kategoriId: 5,
                konumId: 3,
                kullaniciId: 4
            }
        ]);
        console.log("Örnek ilanlar eklendi.");
    }

    const fotografSayisi = await ilanFotograf.count();
    if (fotografSayisi == 0) {
        await ilanFotograf.bulkCreate([
            { ilanId: 1, dosyaYolu: "/static/img/ornek/ilanlar/casio-saat-1.jpg" },
            { ilanId: 1, dosyaYolu: "/static/img/ornek/ilanlar/casio-saat-2.jpg" },
            { ilanId: 2, dosyaYolu: "/static/img/ornek/ilanlar/deri-cuzdan.jpg" },
            { ilanId: 3, dosyaYolu: "/static/img/ornek/ilanlar/ev-anahtari.jpg" },
            { ilanId: 4, dosyaYolu: "/static/img/ornek/ilanlar/kimlik-karti.jpg" },
            { ilanId: 5, dosyaYolu: "/static/img/ornek/ilanlar/kablosuz-kulaklik-1.jpg" },
            { ilanId: 5, dosyaYolu: "/static/img/ornek/ilanlar/kablosuz-kulaklik-2.jpg" },
            { ilanId: 6, dosyaYolu: "/static/img/ornek/ilanlar/sirt-cantasi.jpg" },
            { ilanId: 7, dosyaYolu: "/static/img/ornek/ilanlar/ders-kitabi.jpg" },
            { ilanId: 8, dosyaYolu: "/static/img/ornek/ilanlar/gri-sweatshirt.jpg" },
            { ilanId: 9, dosyaYolu: "/static/img/ornek/ilanlar/sarj-aleti.jpg" },
            { ilanId: 10, dosyaYolu: "/static/img/ornek/ilanlar/usb-bellek.jpg" },
            { ilanId: 11, dosyaYolu: "/static/img/ornek/ilanlar/kirmizi-termos.jpg" },
            { ilanId: 12, dosyaYolu: "/static/img/ornek/ilanlar/numarali-gozluk.jpg" }
        ]);
        console.log("Örnek ilan fotoğrafları eklendi.");
    }

    const soruSayisi = await soru.count();
    if (soruSayisi == 0) {
        await soru.bulkCreate([
            { ilanId: 1, kullaniciId: 3, soru: "Saat tam olarak nerede bulundu?", cevap: "2. kattaki sessiz çalışma alanında, cam kenarındaki masanın üstündeydi.", tarih: "2026-11-28" },
            { ilanId: 1, kullaniciId: 4, soru: "Güvenlik ofisi hafta sonu açık mı?", cevap: null, tarih: "2026-11-29" },
            { ilanId: 2, kullaniciId: 2, soru: "Cüzdanın üzerinde marka yazısı var mı?", cevap: "Hayır, düz kahverengi, sadece köşesi biraz yıpranmış.", tarih: "2026-11-27" },
            { ilanId: 5, kullaniciId: 4, soru: "Kulaklık hangi gün bulundu?", cevap: "Salı akşamı antrenmandan sonra bulundu.", tarih: "2026-11-25" },
            { ilanId: 6, kullaniciId: 3, soru: "Çantanın üzerinde rozet ya da anahtarlık var mı?", cevap: null, tarih: "2026-11-23" },
            { ilanId: 8, kullaniciId: 2, soru: "Sweatshirt hangi bedendi?", cevap: "M beden.", tarih: "2026-11-19" }
        ]);
        console.log("Örnek sorular eklendi.");
    }

    const duyuruSayisi = await duyuru.count();
    if (duyuruSayisi == 0) {
        await duyuru.bulkCreate([
            {
                baslik: "Güvenlik ofisi çalışma saatleri güncellendi",
                slug: "guvenlik-ofisi-calisma-saatleri-guncellendi",
                icerik: "<p>Final haftası boyunca güvenlik ofisi hafta içi <strong>08:00 - 22:00</strong>, cumartesi <strong>10:00 - 18:00</strong> saatleri arasında açık olacaktır.</p><p>Bulduğunuz eşyaları bu saatlerde ofise teslim edebilirsiniz.</p>",
                kapakResmi: "/static/img/ornek/duyurular/calisma-saatleri.jpg",
                tarih: "2026-12-01",
                aktif: true
            },
            {
                baslik: "Dönem sonu sahipsiz eşyalar bağışlanacak",
                slug: "donem-sonu-sahipsiz-esyalar-bagislanacak",
                icerik: "<p>Dönem sonuna kadar sahibi çıkmayan kıyafet ve kırtasiye eşyaları öğrenci topluluklarının yardım kampanyasına bağışlanacaktır.</p><p>Kimlik kartı, elektronik eşya ve cüzdanlar bağışa dahil değildir.</p>",
                kapakResmi: "/static/img/ornek/duyurular/bagis-kampanyasi.jpg",
                tarih: "2026-11-25",
                aktif: true
            },
            {
                baslik: "Kampüs Kayıp Eşya platformu yayında",
                slug: "kampus-kayip-esya-platformu-yayinda",
                icerik: "<p>Artık kaybettiğiniz ya da bulduğunuz eşyalar için ilan açabilirsiniz. Bulunan eşyalar güvenlik ofisinde saklanır; sahibi olduğunuzu düşündüğünüz bir eşya için ilan sayfasından talep oluşturabilirsiniz.</p>",
                kapakResmi: "/static/img/ornek/duyurular/platform-yayinda.jpg",
                tarih: "2026-11-10",
                aktif: true
            },
            {
                baslik: "Kütüphanede eşyalarınızı başıboş bırakmayın",
                slug: "kutuphanede-esyalarinizi-basibos-birakmayin",
                icerik: "<p>Son haftalarda kütüphanede unutulan eşya sayısı arttı. Lütfen masadan kalkarken eşyalarınızı yanınıza alın.</p>",
                kapakResmi: "/static/img/ornek/duyurular/kutuphane-uyari.jpg",
                tarih: "2026-11-05",
                aktif: false
            }
        ]);
        console.log("Örnek duyurular eklendi.");
    }

    const galeriSayisi = await galeri.count();
    if (galeriSayisi == 0) {
        await galeri.bulkCreate([
            { baslik: "Güvenlik ofisi teslim noktası", resim: "/static/img/ornek/galeri/guvenlik-ofisi.jpg", tarih: "2026-11-30" },
            { baslik: "Kayıp eşya dolapları", resim: "/static/img/ornek/galeri/esya-dolaplari.jpg", tarih: "2026-11-28" },
            { baslik: "A Blok bilgilendirme panosu", resim: "/static/img/ornek/galeri/a-blok-pano.jpg", tarih: "2026-11-26" },
            { baslik: "Kütüphane girişi", resim: "/static/img/ornek/galeri/kutuphane-girisi.jpg", tarih: "2026-11-24" },
            { baslik: "Yemekhane", resim: "/static/img/ornek/galeri/yemekhane.jpg", tarih: "2026-11-20" },
            { baslik: "Spor salonu soyunma odası önü", resim: "/static/img/ornek/galeri/spor-salonu.jpg", tarih: "2026-11-18" },
            { baslik: "Otopark girişi", resim: "/static/img/ornek/galeri/otopark-girisi.jpg", tarih: "2026-11-15" },
            { baslik: "Geçen dönemin bağış kampanyası", resim: "/static/img/ornek/galeri/gecen-donem-bagis.jpg", tarih: "2026-11-12" }
        ]);
        console.log("Örnek galeri resimleri eklendi.");
    }

   
    const talepSayisi = await talep.count();
    if (talepSayisi == 0) {
        const ilanVar = await ilan.count({ where: { id: [1, 3, 5] } });
        const kullaniciVar = await kullanici.count({ where: { id: [1, 2, 3, 4] } });
        if (ilanVar === 3 && kullaniciVar === 4) {
            await talep.bulkCreate([
                {
                    ilanId: 5,
                    kullaniciId: 4,
                    tarif: "Beyaz kablosuz kulaklığımın şarj kutusu. Kutunun arka yüzünde kırmızı, kalp şeklinde bir çıkartma var. Sol kulaklığı bir hafta önce kaybetmiştim, o yüzden kutunun içinde sadece sağ kulaklık olmalı.",
                    durum: "Beklemede",
                    createdAt: "2026-12-04 10:15:00"
                },
                {
                    ilanId: 1,
                    kullaniciId: 3,
                    tarif: "Siyah kayışlı dijital bir Casio saat. Kayışın tokası gümüş renkli, ekranın sağ üst köşesinde küçük bir çizik var. Kütüphanede ders çalışırken masada çıkarmıştım.",
                    durum: "Reddedildi",
                    redNedeni: "Tarifiniz saatin ayırt edici özellikleriyle uyuşmuyor. Saatin sizin olduğunu düşünüyorsanız öğrenci kartınızla güvenlik ofisine gelebilirsiniz.",
                    inceleyenId: 1,
                    incelemeTarihi: "2026-11-30 11:20:00",
                    sonucGoruldu: false,
                    createdAt: "2026-11-29 16:40:00"
                },
                {
                    ilanId: 3,
                    kullaniciId: 2,
                    tarif: "Mavi plastik anahtarlığımda 'İzmir 2019' yazan küçük metal bir plaka var. Halkada üç anahtar takılı: biri apartman kapısının, ikisi dairenin anahtarı.",
                    durum: "Onaylandı",
                    inceleyenId: 1,
                    incelemeTarihi: "2026-11-27 09:30:00",
                    sonucGoruldu: true,
                    createdAt: "2026-11-26 18:05:00"
                }
            ], { validate: true });
            await ilan.update({ durum: "Teslim Edildi" }, { where: { id: 3 } });
            console.log("Örnek talepler eklendi.");
        }
    }
}

module.exports = populate;
module.exports.rolleriEkle = rolleriEkle;
