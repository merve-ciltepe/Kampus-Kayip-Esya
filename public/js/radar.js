(() => {
    const sahne = document.getElementById("kampusRadarSahne");
    const veriEtiketi = document.getElementById("radarIlanVerisi");
    const ipucu = document.getElementById("radarIpucu");

    if (!sahne || !veriEtiketi) return;

    const KONUM_KOORDINATLARI = {
        "Kütüphane": { x: 96, y: 44 },
        "A Blok": { x: 202, y: 36 },
        "B Blok": { x: 306, y: 60 },
        "Yemekhane": { x: 94, y: 144 },
        "Kantin": { x: 200, y: 132 },
        "Spor Salonu": { x: 308, y: 176 },
        "Otopark": { x: 136, y: 222 }
    };

    const MERKEZ_KOORDINAT = { x: 200, y: 245 };
    const SVG_GENISLIK = 400;
    const SVG_YUKSEKLIK = 300;
    const RADAR_MERKEZ_X = 200;
    const RADAR_MERKEZ_Y = 150;

    let ilanlar = [];
    try {
        ilanlar = JSON.parse(veriEtiketi.textContent || "[]");
    } catch (hata) {
        ilanlar = [];
    }

    if (!Array.isArray(ilanlar) || ilanlar.length === 0) {
        return;
    }

    const konumSayaci = {};
    const noktalar = [];

    ilanlar.forEach((ilan) => {
        const konumAdi = ilan.konum || "Kampüs";
        const temel = KONUM_KOORDINATLARI[konumAdi] || MERKEZ_KOORDINAT;

        const sira = konumSayaci[konumAdi] || 0;
        konumSayaci[konumAdi] = sira + 1;

        let x = temel.x;
        let y = temel.y;
        if (sira > 0) {
            const yon = sira % 2 === 1 ? 1 : -1;
            const adim = Math.ceil(sira / 2);
            x = Math.min(Math.max(temel.x + yon * adim * 16, 22), SVG_GENISLIK - 22);
            y = Math.max(temel.y - Math.floor(sira / 4) * 12, 18);
        }

        const nokta = document.createElement("a");
        nokta.href = `/ilan/${encodeURIComponent(ilan.slug)}`;
        nokta.className = `radar-nokta ${ilan.tur === "Bulundu" ? "bulundu" : "kayip"}`;
        nokta.style.left = `${(x / SVG_GENISLIK) * 100}%`;
        nokta.style.top = `${(y / SVG_YUKSEKLIK) * 100}%`;
        nokta.setAttribute("aria-label", `${ilan.baslik} (${ilan.tur} - ${konumAdi})`);

        const miniEtiket = document.createElement("span");
        miniEtiket.className = "radar-mini-etiket";
        miniEtiket.textContent = ilan.baslik;
        nokta.appendChild(miniEtiket);

        const rad = Math.atan2(y - RADAR_MERKEZ_Y, x - RADAR_MERKEZ_X);
        const derece = ((rad * 180) / Math.PI + 450) % 360;

        const ipucuGoster = () => {
            if (!ipucu) return;
            ipucu.textContent = "";

            const turEtiket = document.createElement("div");
            turEtiket.className = "fw-bold";
            turEtiket.style.color = ilan.tur === "Bulundu" ? "#2DD4BF" : "#FB923C";
            turEtiket.textContent = `${ilan.tur} · ${konumAdi}`;

            const baslik = document.createElement("div");
            baslik.textContent = ilan.baslik;

            ipucu.appendChild(turEtiket);
            ipucu.appendChild(baslik);

            ipucu.style.left = `${Math.min(Math.max((x / SVG_GENISLIK) * 100, 18), 82)}%`;
            ipucu.style.top = `${Math.max((y / SVG_YUKSEKLIK) * 100, 22)}%`;
            ipucu.classList.add("gorunur");
        };

        const ipucuGizle = () => {
            if (ipucu) ipucu.classList.remove("gorunur");
        };

        nokta.addEventListener("mouseenter", ipucuGoster);
        nokta.addEventListener("focus", ipucuGoster);
        nokta.addEventListener("mouseleave", ipucuGizle);
        nokta.addEventListener("blur", ipucuGizle);

        sahne.appendChild(nokta);
        noktalar.push({ eleman: nokta, aci: derece });
    });

    const hareketAzalt = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!hareketAzalt && noktalar.length > 0) {
        const baslangic = performance.now();
        const turSuresi = 6000;

        const guncelle = (simdi) => {
            const taramaAcisi = (((simdi - baslangic) % turSuresi) / turSuresi) * 360;
            noktalar.forEach((n) => {
                const fark = Math.abs(taramaAcisi - n.aci);
                const yakin = fark < 24 || fark > 336;
                n.eleman.classList.toggle("parliyor", yakin);
            });
            requestAnimationFrame(guncelle);
        };
        requestAnimationFrame(guncelle);
    }
})();
