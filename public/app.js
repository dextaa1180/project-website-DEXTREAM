// Interaksi semua halaman. Semuanya tambahan: halaman tetap terbaca tanpa file ini.
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Kerangka berkilau selama poster belum termuat.
for (const image of document.querySelectorAll(".card img")) {
  if (image.complete) continue;

  const card = image.closest(".card");
  const done = () => card.classList.remove("is-loading");

  card.classList.add("is-loading");
  image.addEventListener("load", done, { once: true });
  image.addEventListener("error", done, { once: true });
}

const slider = document.querySelector(".hero-swiper");

if (slider && window.Swiper) {
  new window.Swiper(slider, {
    centeredSlides: true,
    slidesPerView: 1.1,
    spaceBetween: 10,
    loop: slider.querySelectorAll(".swiper-slide").length > 2,
    effect: "coverflow",
    coverflowEffect: { rotate: 0, stretch: 0, depth: 140, modifier: 1, slideShadows: false },
    breakpoints: { 768: { slidesPerView: 1.25, spaceBetween: 0 } },
    autoplay: reduced ? false : { delay: 4500, disableOnInteraction: false, pauseOnMouseEnter: true },
    pagination: { el: slider.querySelector(".swiper-pagination"), clickable: true },
    navigation: {
      prevEl: slider.querySelector(".swiper-button-prev"),
      nextEl: slider.querySelector(".swiper-button-next"),
    },
  });
}

// Muncul saat di-scroll. Hanya yang masih di bawah layar yang disembunyikan dulu,
// jadi bagian yang sudah terlihat tidak berkedip.
const { gsap, ScrollTrigger } = window;

if (gsap && ScrollTrigger && !reduced) {
  gsap.registerPlugin(ScrollTrigger);

  const below = Array.from(
    document.querySelectorAll(".section-head, .card-grid > *, .marquee, .community-card")
  ).filter((element) => element.getBoundingClientRect().top > innerHeight);

  if (below.length) {
    gsap.set(below, { opacity: 0, y: 28 });
    ScrollTrigger.batch(below, {
      start: "top 94%",
      once: true,
      onEnter: (batch) =>
        gsap.to(batch, {
          opacity: 1,
          y: 0,
          duration: 0.55,
          stagger: 0.06,
          ease: "power2.out",
          // supaya efek hover dari CSS bekerja lagi
          clearProps: "opacity,transform",
        }),
    });
  }
}

// Sorotan yang mengikuti kursor di kartu.
if (matchMedia("(hover: hover)").matches && !reduced) {
  document.addEventListener(
    "pointermove",
    (event) => {
      const card = event.target.closest?.(".card, .community-card");

      if (!card) return;

      const box = card.getBoundingClientRect();

      card.style.setProperty("--mx", `${event.clientX - box.left}px`);
      card.style.setProperty("--my", `${event.clientY - box.top}px`);
    },
    { passive: true }
  );
}

// Garis progres saat pindah halaman.
const root = document.documentElement;

document.addEventListener("click", (event) => {
  const link = event.target.closest?.("a[href]");

  if (!link || event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (link.target || link.hasAttribute("download") || link.origin !== location.origin) return;
  // pindah ke jangkar di halaman yang sama tidak memuat apa pun
  if (link.hash && link.pathname === location.pathname && link.search === location.search) {
    const target = document.getElementById(link.hash.slice(1));

    if (!target) return;

    event.preventDefault();
    target.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
    history.pushState(null, "", link.hash);
    return;
  }

  root.classList.add("navigating");
});
document.addEventListener("submit", () => root.classList.add("navigating"));
// Tombol Back bisa memulihkan halaman beserta garisnya.
addEventListener("pageshow", () => root.classList.remove("navigating"));

// Menu di layar sempit bisa digeser; halaman yang sedang dibuka dibawa ke tampilan.
const current = document.querySelector('.menu [aria-current="page"]');

if (current) current.parentElement.scrollLeft = current.offsetLeft - current.parentElement.offsetLeft - 16;
