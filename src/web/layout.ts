import { html, type Html } from "./html.js";

const menu = [
  ["/", "Home"],
  ["/daftar-anime", "Daftar Anime"],
  ["/jadwal", "Jadwal"],
  ["/ongoing", "On-Going"],
  ["/selesai", "Selesai"],
  ["/genre", "Genre"],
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
  <link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Droid+Sans:400,700&display=swap">
  <link rel="stylesheet" href="/assets/style.css">
</head>
<body>
  <header class="header">
    <div class="wrap">
      <a class="logo" href="/"><img src="/assets/logo.png" alt="" width="52" height="52">DEX<span>TREAM</span></a>
      <form class="search" action="/cari" method="get" role="search">
        <input type="search" name="q" maxlength="50" value="${o.query}" placeholder="Cari anime..." aria-label="Cari anime">
        <button type="submit">Cari</button>
      </form>
    </div>
  </header>
  <nav class="menu">
    <div class="wrap">
      ${menu.map(
        ([href, label]) =>
          html`<a href="${href}"${o.active === href ? html` aria-current="page"` : ""}>${label}</a>`
      )}
    </div>
  </nav>
  <main class="wrap">${o.body}</main>
  <footer class="footer">
    <div class="wrap">
      <p>Situs ini unofficial dan tidak berafiliasi dengan sumber yang digunakan. Hak atas konten tetap milik pemiliknya masing-masing. Domain dan struktur situs sumber bisa berubah sewaktu-waktu, sehingga sebagian halaman bisa berhenti berfungsi.</p>
    </div>
  </footer>
</body>
</html>`.value;
}
