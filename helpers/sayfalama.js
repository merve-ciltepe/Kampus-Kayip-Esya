function sayfaNumarasi(query) {
    const sayi = Number(query.sayfa);
    if (Number.isSafeInteger(sayi) && sayi >= 1) {
        return sayi;
    }
    return 1;
}

function offsetHesapla(sayfa, sayfaBasina) {
    return (sayfa - 1) * sayfaBasina;
}

function sayfaAdresi(temelAdres, filtreler, sayfa) {
    const parcalar = [];
    Object.keys(filtreler).forEach((ad) => {
        if (filtreler[ad] !== "") {
            parcalar.push(ad + "=" + encodeURIComponent(filtreler[ad]));
        }
    });
    if (sayfa > 1) {
        parcalar.push("sayfa=" + sayfa);
    }
    if (parcalar.length === 0) {
        return temelAdres;
    }
    return temelAdres + "?" + parcalar.join("&");
}

function sayfalamaBilgisi(sayfa, toplamKayit, sayfaBasina, temelAdres, filtreler) {
    const toplamSayfa = Math.ceil(toplamKayit / sayfaBasina);

    const sayfalar = [];
    for (let no = 1; no <= toplamSayfa; no++) {
        sayfalar.push({
            no: no,
            adres: sayfaAdresi(temelAdres, filtreler, no),
            aktif: no === sayfa
        });
    }

    return {
        sayfa: sayfa,
        toplamSayfa: toplamSayfa,
        onceki: sayfa > 1 ? sayfaAdresi(temelAdres, filtreler, sayfa - 1) : null,
        sonraki: sayfa < toplamSayfa ? sayfaAdresi(temelAdres, filtreler, sayfa + 1) : null,
        sayfalar: sayfalar
    };
}

module.exports = { sayfaNumarasi, offsetHesapla, sayfaAdresi, sayfalamaBilgisi };
