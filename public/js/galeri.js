const sliderlar = [];
document.querySelectorAll(".galeri-slider").forEach((kutu) => {
    const slider = new Swiper(kutu, {
        effect: "fade",
        fadeEffect: { crossFade: true },
        speed: 800,
        rewind: true,
        autoplay: {
            delay: 4000,
            pauseOnMouseEnter: true,
            disableOnInteraction: false
        },
        navigation: {
            nextEl: kutu.querySelector(".swiper-button-next"),
            prevEl: kutu.querySelector(".swiper-button-prev")
        },
        pagination: {
            el: kutu.querySelector(".swiper-pagination"),
            clickable: true
        },
        a11y: {
            prevSlideMessage: "Önceki resim",
            nextSlideMessage: "Sonraki resim",
            paginationBulletMessage: "{{index}}. resme git"
        }
    });
    sliderlar.push(slider);
});

function htmlKacis(metin) {
    const div = document.createElement("div");
    div.textContent = metin;
    return div.innerHTML;
}

document.querySelectorAll(".glightbox").forEach((link) => {
    link.setAttribute("data-title", htmlKacis(link.getAttribute("data-baslik") || ""));
});

const lightbox = GLightbox({
    selector: ".glightbox",
    touchNavigation: true,
    keyboardNavigation: true,
    closeOnOutsideClick: true,
    loop: true
});

lightbox.on("open", () => {
    sliderlar.forEach((s) => s.autoplay.stop());
});
lightbox.on("close", () => {
    sliderlar.forEach((s) => s.autoplay.start());
});
