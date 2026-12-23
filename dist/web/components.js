import { html, safeUrl } from "./html.js";
// `href` di komponen ini adalah path internal buatan kita, bukan URL dari sumber.
export function animeCard(o) {
    const poster = safeUrl(o.poster);
    return html `<a class="card" href="${o.href}"${o.tabindex === undefined ? "" : html ` tabindex="${o.tabindex}"`}>
  ${poster
        ? html `<img src="${poster}" alt="" loading="lazy">`
        : html `<span class="card-noposter">Tanpa poster</span>`}
  <span class="card-left">
    ${o.topLeft ? html `<span>${o.topLeft}</span>` : ""}
    ${o.date ? html `<span>${o.date}</span>` : ""}
  </span>
  ${o.badge ? html `<span class="card-badge">${o.badge}</span>` : ""}
  <span class="card-title">${o.title}</span>
</a>`;
}
export function ongoingCard(anime) {
    return animeCard({
        href: `/anime/${encodeURIComponent(anime.animeId)}`,
        title: anime.title,
        poster: anime.poster,
        topLeft: anime.episodes && `Episode ${anime.episodes}`,
        date: anime.latestReleaseDate,
        badge: anime.releaseDay,
    });
}
export function completedCard(anime, tabindex) {
    return animeCard({
        tabindex,
        href: `/anime/${encodeURIComponent(anime.animeId)}`,
        title: anime.title,
        poster: anime.poster,
        topLeft: anime.episodes && `${anime.episodes} Episode`,
        date: anime.lastReleaseDate,
        badge: anime.score && `★ ${anime.score}`,
    });
}
export function cardGrid(cards) {
    return cards.length
        ? html `<div class="card-grid">${cards}</div>`
        : html `<p class="empty">Belum ada anime di sini.</p>`;
}
export function section(title, body, moreHref, accent) {
    return html `<section class="section">
  <div class="section-head">
    <h2>${title}${accent ? html `, <em>${accent}</em>` : ""}</h2>
    ${moreHref ? html `<a href="${moreHref}">Lihat semua</a>` : ""}
  </div>
  ${body}
</section>`;
}
export function pager(base, p) {
    if (!p?.prevPage && !p?.nextPage)
        return html ``;
    return html `<nav class="pager" aria-label="Halaman">
  ${p.prevPage ? html `<a href="${base}?page=${p.prevPage}">Sebelumnya</a>` : ""}
  ${p.currentPage ? html `<span>Halaman ${p.currentPage}</span>` : ""}
  ${p.nextPage ? html `<a href="${base}?page=${p.nextPage}">Berikutnya</a>` : ""}
</nav>`;
}
