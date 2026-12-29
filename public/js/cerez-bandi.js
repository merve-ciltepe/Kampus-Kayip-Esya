const cerezTamamButonu = document.getElementById("cerezTamam");

if (cerezTamamButonu) {
    cerezTamamButonu.addEventListener("click", () => {
        document.cookie = "cerez_onay=1; max-age=" + (365 * 24 * 60 * 60) + "; path=/; samesite=lax";
        document.getElementById("cerezBandi").remove();
    });
}
