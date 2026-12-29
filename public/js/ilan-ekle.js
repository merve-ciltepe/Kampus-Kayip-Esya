document.addEventListener("DOMContentLoaded", () => {
    const turSecimi = document.getElementById("tur");
    const gizliAlan = document.getElementById("gizliDetayAlani");

    const alaniGuncelle = () => {
        if (turSecimi.value === "Bulundu") {
            gizliAlan.classList.remove("d-none");
        } else {
            gizliAlan.classList.add("d-none");
        }
    };

    turSecimi.addEventListener("change", alaniGuncelle);
    alaniGuncelle();
});
