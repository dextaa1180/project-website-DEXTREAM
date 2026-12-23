import { html, type Html } from "./html.js";

const menu = [
  ["/", "Beranda"],
  ["/daftar-anime", "Daftar Anime"],
  ["/jadwal", "Jadwal"],
  ["/ongoing", "On-Going"],
  ["/selesai", "Selesai"],
  ["/genre", "Genre"],
  ["/#komunitas", "Komunitas"],
] as const;


/** Dokumen HTML lengkap. `active` adalah href menu yang sedang dibuka. */
export function layout(o: {
  title: string;
  active?: string;
  query?: string;
  body: Html;
}): string {
  return html`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${o.title} | DEXTREAM</title>
  <link rel="icon" href="/assets/favicon.png" type="image/png">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Fraunces:ital,wght@1,400;1,500&display=swap">
  <link rel="stylesheet" href="/assets/app.css">
  <script src="/assets/intro.js"></script>
  <script defer src="/assets/vendor/swiper.js"></script>
  <script defer src="/assets/vendor/gsap.js"></script>
  <script defer src="/assets/vendor/scrolltrigger.js"></script>
  <script defer src="/assets/app.js"></script>
  <script defer src="/assets/vendor/alpine.js"></script>
</head>
<body>
  <div class="splash" aria-hidden="true">
    <img src="/assets/logo.png" alt="" width="128" height="128">
    <span class="splash-name">DEX<span>TREAM</span></span>
    <span class="splash-bar"><i></i></span>
  </div>
  <div class="progress" aria-hidden="true"></div>
  <div class="backdrop" aria-hidden="true"></div>
  <header class="header" x-data="{ scrolled: false }" x-init="scrolled = scrollY > 8" :class="{ 'is-scrolled': scrolled }" @scroll.window.passive="scrolled = scrollY > 8">
    <div class="wrap">
      <a class="logo" href="/"><img src="/assets/logo.png" alt="" width="44" height="44"><span>DEX<span>TREAM</span></span></a>
      <nav class="menu" aria-label="Menu utama">
        ${menu.map(
          ([href, label]) =>
            html`<a href="${href}"${o.active === href ? html` aria-current="page"` : ""}>${label}</a>`
        )}
      </nav>
      <form class="search" action="/cari" method="get" role="search">
        <input type="search" name="q" maxlength="50" value="${o.query}" placeholder="Cari anime..." aria-label="Cari anime">
        <button type="submit" aria-label="Cari"><span class="icon icon-search"></span></button>
      </form>
    </div>
  </header>
  <main class="wrap">${o.body}</main>
  <footer class="footer">
    <div class="wrap">
      <a class="logo" href="/"><img src="/assets/logo.png" alt="" width="36" height="36" loading="lazy"><span>DEX<span>TREAM</span></span></a>
      <p>Situs ini unofficial dan tidak berafiliasi dengan sumber yang digunakan. Hak atas konten tetap milik pemiliknya masing-masing. Domain dan struktur situs sumber bisa berubah sewaktu-waktu, sehingga sebagian halaman bisa berhenti berfungsi.</p>
    </div>
  </footer>
  <button type="button" class="to-top" aria-label="Kembali ke atas" x-data="{ show: false }" x-show="show" x-cloak x-transition @scroll.window.passive="show = scrollY > 600" @click="scrollTo({ top: 0, behavior: 'smooth' })">
    <span class="icon icon-arrow-up"></span>
  </button>
</body>
</html>`.value;
}
