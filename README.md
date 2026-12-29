# Kampüs Kayıp Eşya Platformu

Kampüste kaybolan ve bulunan eşyaların ilan olarak paylaşıldığı bir web sitesi. Eşyayı bulan kişi "Bulundu" ilanı açar ve eşyayı güvenlik ofisine bırakır; ilana sadece güvenlik ofisinin görebildiği bir **gizli detay** yazar. Eşyasını kaybeden kişi "Kayıp" ilanı açar ya da bulunan bir eşya için **"Bu eşya benim"** talebi oluşturup eşyayı tarif eder. Güvenlik ofisi (admin) tarifi gizli detayla karşılaştırır, uyuşuyorsa talebi onaylar ve eşya öğrenci kartıyla sahibine teslim edilir. Web programlama dersi dönem projesidir.

## Ekran görüntüleri

**Ana sayfa**

![Ana sayfa](docs/ekran-goruntuleri/ana-sayfa.png)

![Nasıl çalışır bölümü](docs/ekran-goruntuleri/nasil-calisir.png)

**İlanlar**

![İlan listesi](docs/ekran-goruntuleri/ilanlar.png)

**Yönetim paneli**

![Yönetim paneli özet ekranı](docs/ekran-goruntuleri/admin-dashboard.png)

![Yönetim paneli galeri sayfası](docs/ekran-goruntuleri/admin-galeri.png)

## Özellikler

**Ziyaretçi ve üye tarafı**
- İlan listesi: tür, kategori, konum ve metinle filtreleme, sayfalama
- İlan detayı: fotoğraflar, herkese açık soru-cevap, benzer ilanlar
- Kayıt, giriş ("beni hatırla"), çıkış; şifreler bcrypt ile saklanır. Yeni kayıtlar **yönetici onayından** sonra giriş yapabilir
- Menü kullanıcı tipine göre değişir: misafir (Ana Sayfa, İlanlar, Duyurular, Galeri, Site Haritası), onaylı üye (+ İlan Ekle, İlanlarım, Taleplerim), moderatör/admin (+ Yönetim Paneli)
- Fotoğraflı ilan ekleme, kendi ilanını düzenleme ve silme (düzenlenen ilan yeniden onaya düşer)
- "Bu eşya benim" talebi: tarif yazma, talebi geri çekme, sonucu profilde ve Taleplerim sayfasında görme
- Duyurular, çerez bandı ve çerez politikası
- Galeri: otomatik geçen slider (Swiper) ve tıklayınca açılan lightbox (GLightbox); ana sayfada "Galeriden" slider'ı
- Site haritası: veritabanından üretilen `sitemap.xml` (tarayıcıda XSL ile tablo olarak görünür), navbar'da XML'i Fetch + DOMParser ile okuyup gösteren yan panel ve HTML site haritası sayfası
- Ziyaretçi sayacı IP kontrollü: aynı IP 3 saat içinde tekrar sayılmaz (süre `.env`'de)

**Yönetim paneli** (admin ve moderatör; rol yetkisi `rols` tablosundaki yetki seviyesinden gelir)
- Dashboard: özet kartlar, onay bekleyen ilanlar, bekleyen talepler, ziyaretçi ve online sayıları
- İlan onaylama, düzenleme (gizli detay, durum, slug dahil), silme
- Talep inceleme: tarif ↔ gizli detay yan yana; onay (transaction ile aynı ilanın diğer bekleyen talepleri otomatik reddedilir), gerekçeli red, teslim
- Soru silme (moderatör de yapabilir)
- Sadece admin: ilan silme, duyuru CRUD (CKEditor, kapak resmi), galeri (çoklu yükleme)
- Sadece admin: kullanıcı ekleme/düzenleme/silme (ortak form, rol açılır listesi), onay bekleyen kullanıcıları onaylama ve pasifleştirme, rol yönetimi (`/admin/roller`)

**Güvenlik**
- Bütün POST formlarında CSRF koruması, oturumlar MySQL'de
- Her kural sunucuda kontrol edilir (tarayıcıdaki form kontrolleri sadece kolaylık içindir)
- Gizli detay kullanıcı tarafındaki sorgulara hiç çekilmez; kullanıcı metinleri HTML olarak kaçışlanır
- Dosya yüklemede tür, boyut (5 MB) ve sayı sınırı

## Kullanılan teknolojiler

- **Node.js**, **Express 5**, **EJS**
- **MySQL** + **Sequelize** (mysql2 sürücüsü)
- express-session + connect-session-sequelize, cookie-parser, bcrypt, csurf, multer, slugify, dotenv
- Bootstrap 5, Bootstrap Icons, Font Awesome, simple-datatables, CKEditor 5 (CDN)
- Geliştirme: nodemon

## Kurulum

Gerekenler: **Node.js** (18 ya da üstü) ve çalışan bir **MySQL Server**.

1. Projeyi indirin ve klasöre girin.
2. `.env.ornek` dosyasının bir kopyasını oluşturup adını **`.env`** yapın; MySQL kullanıcı adınızı ve şifrenizi yazın. `SESSION_SECRET` için uzun rastgele bir değer üretebilirsiniz:
   ```
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
3. Paketleri kurun:
   ```
   npm install
   ```
4. Veritabanını oluşturun (`.env`'deki `DB_NAME`, varsayılan `kayip_esya`):
   ```
   npm run db:olustur
   ```
5. Sunucuyu başlatın (ilk açılışta tablolar ve örnek veriler otomatik eklenir):
   ```
   npm run dev
   ```
6. Tarayıcıda **http://localhost:3000** adresini açın (port `.env`'deki `PORT` ile değiştirilebilir).

Port kullanımdaysa sunucu açık bir Türkçe mesajla kapanır; başka bir terminalde açık kalmış sunucuyu kapatıp tekrar deneyin.

## Demo hesaplar

| Rol | E-posta | Şifre |
|---|---|---|
| Admin (Güvenlik Ofisi) | guvenlik@kampus.edu.tr | `Admin123!` |
| Moderatör | moderator@kampus.edu.tr | `Moderator123!` |
| Üye | ayse.kaya@kampus.edu.tr | `Uye123!` |
| Üye | mehmet.demir@kampus.edu.tr | `Uye123!` |
| Üye | zeynep.yildiz@kampus.edu.tr | `Uye123!` |
| Üye (onay bekliyor, giriş yapamaz) | onay.bekleyen@kampus.edu.tr | `Uye123!` |

Örnek veride ilanlar, sorular, duyurular, galeri resimleri ve 3 talep (bekleyen, reddedilmiş, onaylanıp teslim edilmiş) vardır.

## Klasör yapısı

```
kayip-esya/
├── index.js          Giriş dosyası: ayarlar, middleware sırası, route'lar, sunucuyu başlatma
├── data/             Veritabanı bağlantısı ve veritabanı oluşturma betiği
├── models/           Sequelize modelleri, ilişkiler, örnek veri
├── routes/           Adresler: kullanıcı, giriş/kayıt, admin
├── controller/       Sayfaların işini yapan fonksiyonlar
├── middleware/       Session, yetki kontrolü, CSRF, sayaçlar, ortak değişkenler
├── helpers/          Ortak yardımcı fonksiyonlar (dosya yükleme, slug, sayfalama, talep kuralları ...)
├── views/            EJS sayfaları (user, admin, auth, error, partials)
├── docs/             README'deki ekran görüntüleri
└── public/           CSS, JavaScript, resimler, şablon dosyaları (vendor), yüklenen dosyalar (uploads)
```

## Frontend şablonları ve lisansları

| Şablon | Kaynak | Sürüm | Lisans | Kullanıldığı yer |
|---|---|---|---|---|
| Soft UI Design System | https://github.com/creativetimofficial/soft-ui-design-system | 1.1.0 | MIT (Creative Tim) | Kullanıcı tarafı |
| Soft UI Dashboard | https://github.com/creativetimofficial/soft-ui-dashboard | 1.0.7 | MIT (Creative Tim) | Projede dosyaları duruyor, şu an kullanılmıyor |
| Shop Homepage | https://github.com/StartBootstrap/startbootstrap-shop-homepage | 5.0.6 | MIT (Copyright 2013-2023 Start Bootstrap LLC) | Site simgesi (favicon) |
| SB Admin | https://github.com/StartBootstrap/startbootstrap-sb-admin | 7.0.7 | MIT (Copyright 2013-2023 Start Bootstrap LLC) | Admin paneli |

Örnek verideki ilan, duyuru ve galeri fotoğrafları (`public/img/ornek/`) **Wikimedia Commons** üzerinden açık lisanslı (`Public domain`, `CC BY`, `CC BY-SA`) görsellerden alınmıştır.

Şablon dosyaları `public/vendor/` altında, lisans yorumlarıyla birlikte değiştirilmeden duruyor. Bootstrap (5.2.3), Bootstrap Icons (1.5.0), Font Awesome (6.3.0), simple-datatables (7.1.2) ve CKEditor 5 (41.2.0) CDN'den yüklenir.

Galeri kütüphaneleri (jsDelivr CDN, sabit sürüm):

| Kütüphane | Kaynak | Sürüm | Lisans | Kullanıldığı yer |
|---|---|---|---|---|
| Swiper | https://github.com/nolimits4web/swiper | 14.5.0 | MIT | Galeri ve ana sayfa slider'ları |
| GLightbox | https://github.com/biati-digital/glightbox | 3.3.1 | MIT | Galeri lightbox'ı |
