window.addEventListener("DOMContentLoaded", () => {

    const tablo = document.getElementById("veriTablosu");
    if (tablo) {
        new simpleDatatables.DataTable(tablo, {
            perPage: 10,
            labels: {
                placeholder: "Tabloda ara...",
                searchTitle: "Tabloda ara",
                perPage: "kayıt göster",
                noRows: "Kayıt yok",
                info: "{rows} kayıttan {start} - {end} arası gösteriliyor",
                noResults: "Aramana uyan kayıt bulunamadı"
            }
        });
    }

    const silModal = document.getElementById("silModal");
    if (silModal) {
        silModal.addEventListener("show.bs.modal", (event) => {
            const buton = event.relatedTarget;
            const ad = buton.getAttribute("data-sil-adi");
            document.getElementById("silinecekAd").textContent = ad;

            const adres = buton.getAttribute("data-sil-adres");
            document.getElementById("silFormu").action = adres || "";
            document.getElementById("silButonu").disabled = !adres;
        });
    }

    const icerikAlani = document.getElementById("icerik");
    if (icerikAlani && typeof ClassicEditor !== "undefined") {
        ClassicEditor.create(icerikAlani, { language: "tr" })
            .catch((hata) => console.error(hata));
    }
});
