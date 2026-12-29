<?xml version="1.0" encoding="UTF-8"?>
<!--
    DOSYA: public/sitemap.xsl   (tarayıcıdan adresi: /static/sitemap.xsl)
    GÖREVİ: (9. aşama) /sitemap.xml tarayıcıda açılınca ham XML kodu yerine okunaklı bir HTML
            sayfası görünsün diye kullanılan XSL STİL DOSYASI.

    XSL NEDİR? (derste görmediğimiz bir teknik, kısaca)
            XSL (XSLT), bir XML dosyasını başka bir biçime (burada HTML'e) dönüştüren kurallar
            dosyasıdır. Kendisi de XML'dir. sitemap.xml'in başındaki
                <?xml-stylesheet type="text/xsl" href="/static/sitemap.xsl"?>
            satırını gören tarayıcı bu dosyayı indirir, kuralları XML'e uygular ve çıkan HTML'i
            gösterir. Dönüşüm TARAYICIDA yapılır; sunucuya gelen istek ve XML'in kendisi
            değişmez (arama motorları yine aynı XML'i okur).
            Kullandığımız birkaç XSL komutu (EJS'deki karşılığıyla):
              xsl:template match="/"    → "XML'in köküne gelince şu HTML'i yaz" (sayfanın iskeleti)
              xsl:for-each select="..." → döngü (EJS'deki forEach)
              xsl:value-of select="..." → değeri yaz (EJS'deki eşittir işaretli etiket; kaçışlıdır)
              xsl:if test="..."         → koşul (EJS'deki if)
              xsl:call-template         → aynı HTML parçasını tekrar kullanma (EJS'deki include)
              count(...)                → kaç tane olduğunu sayar
              {sm:loc}                  → bir HTML özelliğinin içine değer yazmak (href="{sm:loc}")
            "sm:" ve "site:" önekleri XML'deki ad alanlarıdır (namespace): sm = sitemap standardının
            etiketleri (url, loc, lastmod), site = bizim eklediğimiz etiketler (bolum, baslik).
            Adlar sitemap.xml'dekiyle AYNI olmalı; yoksa XSL hiçbir etiketi bulamaz.

    NOT: Chrome yeni sürümlerinde XSL desteğini kaldırma kararı aldı. O tarayıcılarda sitemap.xml'deki
         ikinci satırdaki CSS yedeği (public/css/sitemap-xml.css) devreye girer; asıl okunaklı görünüm
         navbar'daki "Site Haritası" panelidir (public/js/site-haritasi-paneli.js). Firefox ve Safari
         XSL'i destekliyor.
    BU DOSYAYI KULLANANLAR: controller/site.js → sitemapXml (xml-stylesheet satırı)
    BU DOSYANIN KULLANDIKLARI: yok (kendi CSS'i içinde; dış dosya yüklemiyor)
-->
<xsl:stylesheet version="1.0"
    xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
    xmlns:sm="http://www.sitemaps.org/schemas/sitemap/0.9"
    xmlns:site="urn:kampus-kayip-esya:sitemap"
    exclude-result-prefixes="sm site">

    <!-- Çıktı HTML olsun, Türkçe karakterler bozulmasın -->
    <xsl:output method="html" encoding="UTF-8" indent="yes"/>

    <!-- Kökte: sayfanın iskeleti -->
    <xsl:template match="/">
        <html lang="tr">
            <head>
                <meta charset="UTF-8"/>
                <title>XML Site Haritası | Kampüs Kayıp Eşya</title>
                <style>
                    body { font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; margin: 0; background: #f8f9fa; color: #212529; }
                    header { background: #212529; color: #fff; padding: 24px 32px; }
                    header h1 { margin: 0 0 6px; font-size: 1.6rem; }
                    header p { margin: 0; color: #adb5bd; font-size: 0.95rem; }
                    header a { color: #fff; }
                    main { max-width: 1000px; margin: 24px auto; padding: 0 16px; }
                    h2 { font-size: 1.15rem; margin: 28px 0 8px; }
                    .sayi { background: #6c757d; color: #fff; border-radius: 10px; padding: 1px 8px; font-size: 0.8rem; margin-left: 6px; }
                    table { width: 100%; border-collapse: collapse; background: #fff; border: 1px solid #dee2e6; }
                    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #dee2e6; font-size: 0.9rem; vertical-align: top; }
                    th { background: #e9ecef; }
                    td.adres { color: #6c757d; word-break: break-all; }
                    a { color: #0d6efd; text-decoration: none; }
                    a:hover { text-decoration: underline; }
                </style>
            </head>
            <body>
                <header>
                    <h1>XML Site Haritası</h1>
                    <p>
                        Bu dosya arama motorları için hazırlanmış bir sitemap'tir; burada okunaklı hali gösteriliyor.
                        Toplam <strong><xsl:value-of select="count(sm:urlset/sm:url)"/></strong> adres.
                        <a href="/site-haritasi">Site haritası sayfasına git</a>
                    </p>
                </header>
                <main>
                    <!-- Her bölüm için aynı tabloyu çizen şablonu çağırıyoruz (EJS'deki include gibi) -->
                    <xsl:call-template name="bolumTablosu"><xsl:with-param name="bolum" select="'Sayfalar'"/></xsl:call-template>
                    <xsl:call-template name="bolumTablosu"><xsl:with-param name="bolum" select="'Kategoriler'"/></xsl:call-template>
                    <xsl:call-template name="bolumTablosu"><xsl:with-param name="bolum" select="'İlanlar'"/></xsl:call-template>
                    <xsl:call-template name="bolumTablosu"><xsl:with-param name="bolum" select="'Duyurular'"/></xsl:call-template>
                </main>
            </body>
        </html>
    </xsl:template>

    <!-- Bir bölümün başlığı ve tablosu. $bolum: "Sayfalar", "İlanlar" ... -->
    <xsl:template name="bolumTablosu">
        <xsl:param name="bolum"/>
        <!-- Bu bölüme ait <url>'ler: site:bolum etiketi $bolum'a eşit olanlar -->
        <xsl:variable name="kayitlar" select="sm:urlset/sm:url[site:bolum = $bolum]"/>
        <h2>
            <xsl:value-of select="$bolum"/>
            <span class="sayi"><xsl:value-of select="count($kayitlar)"/></span>
        </h2>
        <xsl:if test="count($kayitlar) = 0">
            <p>Bu bölümde adres yok.</p>
        </xsl:if>
        <xsl:if test="count($kayitlar) &gt; 0">
            <table>
                <tr><th>#</th><th>Başlık</th><th>Adres</th><th>Son güncelleme</th></tr>
                <xsl:for-each select="$kayitlar">
                    <tr>
                        <!-- position(): döngüdeki sıra numarası (1, 2, 3 ...) -->
                        <td><xsl:value-of select="position()"/></td>
                        <td><a href="{sm:loc}"><xsl:value-of select="site:baslik"/></a></td>
                        <td class="adres"><xsl:value-of select="sm:loc"/></td>
                        <!-- lastmod "2026-12-05T14:05:12.000Z" → ilk 10 karakter "2026-12-05" -->
                        <td><xsl:value-of select="substring(sm:lastmod, 1, 10)"/></td>
                    </tr>
                </xsl:for-each>
            </table>
        </xsl:if>
    </xsl:template>
</xsl:stylesheet>
