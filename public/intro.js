// Animasi pembuka sekali per kunjungan. Dimuat tanpa defer di <head> supaya halaman
// tidak sempat tampil sebelum splash.
try {
  if (!sessionStorage.getItem("dx-intro") && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.documentElement.classList.add("intro");
    sessionStorage.setItem("dx-intro", "1");
  }
} catch {}
