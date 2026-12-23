import type * as T from "@interfaces/otakudesu.interface.js";
import { html, safeUrl, type Html } from "./html.js";

// `href` di komponen ini adalah path internal buatan kita, bukan URL dari sumber.
export function animeCard(o: {
  href: string;
  title: string;
  poster?: string | undefined;
  topLeft?: string | undefined;
  date?: string | undefined;
  badge?: string | undefined;
  tabindex?: number | undefined;
}): Html {
  const poster = safeUrl(o.poster);

  return html`<a class="card" href="${o.href}"${o.tabindex === undefined ? "" : html` tabindex="${o.tabindex}"`}>
  ${poster
    ? html`<img src="${poster}" alt="" loading="lazy">`
    : html`<span class="card-noposter">Tanpa poster</span>`}
  <span class="card-left">
    ${o.topLeft ? html`<span>${o.topLeft}</span>` : ""}
    ${o.date ? html`<span>${o.date}</span>` : ""}
  </span>
  ${o.badge ? html`<span class="card-badge">${o.badge}</span>` : ""}
  <span class="card-title">${o.title}</span>
</a>`;
}

export function ongoingCard(anime: T.IOngoingAnimeCard): Html {
  return animeCard({
    href: `/anime/${encodeURIComponent(anime.animeId)}`,
    title: anime.title,
    poster: anime.poster,
    topLeft: anime.episodes && `Episode ${anime.episodes}`,
    date: anime.latestReleaseDate,
    badge: anime.releaseDay,
  });
}

export function completedCard(anime: T.ICompletedAnimeCard, tabindex?: number): Html {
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

export function cardGrid(cards: Html[]): Html {
  return cards.length
    ? html`<div class="card-grid">${cards}</div>`
    : html`<p class="empty">Belum ada anime di sini.</p>`;
}

export function section(title: string, body: Html, moreHref?: string, accent?: string): Html {
  return html`<section class="section">
  <div class="section-head">
    <h2>${title}${accent ? html`, <em>${accent}</em>` : ""}</h2>
    ${moreHref ? html`<a href="${moreHref}">Lihat semua</a>` : ""}
  </div>
  ${body}
</section>`;
}

export function pager(base: string, p: IPagination | undefined): Html {
  if (!p?.prevPage && !p?.nextPage) return html``;

  return html`<nav class="pager" aria-label="Halaman">
  ${p.prevPage ? html`<a href="${base}?page=${p.prevPage}">Sebelumnya</a>` : ""}
  ${p.currentPage ? html`<span>Halaman ${p.currentPage}</span>` : ""}
  ${p.nextPage ? html`<a href="${base}?page=${p.nextPage}">Berikutnya</a>` : ""}
</nav>`;
}
