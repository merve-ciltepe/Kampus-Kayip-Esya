(() => {
    const hareketAzalt = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fareVar = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    const navbar = document.querySelector(".site-navbar");
    const ilerlemeCubugu = document.getElementById("kaydirmaCubugu");

    const kaydirmaGuncelle = () => {
        const y = window.scrollY;
        if (navbar) {
            navbar.classList.toggle("kaydirildi", y > 20);
        }
        if (ilerlemeCubugu) {
            const toplam = document.documentElement.scrollHeight - window.innerHeight;
            const oran = toplam > 0 ? Math.min((y / toplam) * 100, 100) : 0;
            ilerlemeCubugu.style.width = `${oran}%`;
        }
    };
    kaydirmaGuncelle();
    window.addEventListener("scroll", kaydirmaGuncelle, { passive: true });

    const gorunecekler = document.querySelectorAll(".gorunur-animasyon, .adimlar-kapsayici");
    if (gorunecekler.length > 0) {
        if (hareketAzalt || !("IntersectionObserver" in window)) {
            gorunecekler.forEach((oge) => oge.classList.add("gorundu"));
        } else {
            const gozlemci = new IntersectionObserver((girdiler, obs) => {
                girdiler.forEach((girdi) => {
                    if (girdi.isIntersecting) {
                        girdi.target.classList.add("gorundu");
                        obs.unobserve(girdi.target);
                    }
                });
            }, { threshold: 0.12 });
            gorunecekler.forEach((oge) => gozlemci.observe(oge));
        }
    }

    const sayaclar = document.querySelectorAll("[data-sayac]");
    if (sayaclar.length > 0) {
        const sayaciBaslat = (oge) => {
            const hedef = parseInt(oge.getAttribute("data-sayac"), 10);
            if (Number.isNaN(hedef) || hedef <= 0 || hareketAzalt) {
                oge.textContent = Number.isNaN(hedef) ? "0" : String(hedef);
                return;
            }
            const sure = 900;
            const baslangic = performance.now();
            const adim = (simdi) => {
                const t = Math.min((simdi - baslangic) / sure, 1);
                const yumusak = 1 - Math.pow(1 - t, 3);
                oge.textContent = String(Math.round(hedef * yumusak));
                if (t < 1) {
                    requestAnimationFrame(adim);
                } else {
                    oge.textContent = String(hedef);
                }
            };
            requestAnimationFrame(adim);
        };

        if (hareketAzalt || !("IntersectionObserver" in window)) {
            sayaclar.forEach(sayaciBaslat);
        } else {
            const sayacObs = new IntersectionObserver((girdiler, obs) => {
                girdiler.forEach((girdi) => {
                    if (girdi.isIntersecting) {
                        sayaciBaslat(girdi.target);
                        obs.unobserve(girdi.target);
                    }
                });
            }, { threshold: 0.25 });
            sayaclar.forEach((oge) => sayacObs.observe(oge));
        }
    }

    if (fareVar && !hareketAzalt) {
        document.querySelectorAll(".ilan-gorsel-kapsayici").forEach((kutu) => {
            const resim = kutu.querySelector(".ilan-karti-resim");
            const mercek = kutu.querySelector(".buyutec-mercek");
            if (!resim || !mercek) return;

            const buyutme = 2.15;

            kutu.addEventListener("mouseenter", () => {
                mercek.style.backgroundImage = `url("${resim.src}")`;
                mercek.classList.add("aktif");
            });

            kutu.addEventListener("mousemove", (olay) => {
                const r = kutu.getBoundingClientRect();
                const x = olay.clientX - r.left;
                const y = olay.clientY - r.top;

                mercek.style.left = `${x}px`;
                mercek.style.top = `${y}px`;
                mercek.style.backgroundSize = `${r.width * buyutme}px ${r.height * buyutme}px`;
                mercek.style.backgroundPosition = `${(x / r.width) * 100}% ${(y / r.height) * 100}%`;
            });

            kutu.addEventListener("mouseleave", () => {
                mercek.classList.remove("aktif");
            });
        });
    }

    const muhurler = document.querySelectorAll(".teslim-muhru");
    if (muhurler.length > 0) {
        if (hareketAzalt || !("IntersectionObserver" in window)) {
            muhurler.forEach((m) => m.classList.add("muhur-basildi"));
        } else {
            muhurler.forEach((m) => m.classList.add("muhur-animasyon-hazir"));
            const muhurObs = new IntersectionObserver((girdiler, obs) => {
                girdiler.forEach((girdi) => {
                    if (girdi.isIntersecting) {
                        girdi.target.classList.remove("muhur-animasyon-hazir");
                        girdi.target.classList.add("muhur-basildi");
                        obs.unobserve(girdi.target);
                    }
                });
            }, { threshold: 0.35 });
            muhurler.forEach((m) => muhurObs.observe(m));
        }
    }
})();
