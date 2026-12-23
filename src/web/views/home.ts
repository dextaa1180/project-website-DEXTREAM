import type * as T from "@interfaces/otakudesu.interface.js";
import { communitySection } from "../community.js";
import { cardGrid, completedCard, ongoingCard, section } from "../components.js";
import { html, safeUrl, type Html } from "../html.js";
import { layout } from "../layout.js";

/** Anime yang tampil di slider. */
export function featured({ ongoing }: T.IHome): T.IOngoingAnimeCard[] {
  return ongoing.animeList.slice(0, 6);
}

// Slider anime terbaru; digerakkan Swiper di public/app.js.
function hero(animeList: T.IOngoingAnimeCard[], banners: (string | undefined)[]): Html | "" {
  if (!animeList.length) return "";

  const slides = animeList.map((anime, i) => {
    const poster = safeUrl(anime.poster);
    const banner = safeUrl(banners[i]);
    const info = [anime.episodes && `Episode ${anime.episodes}`, anime.releaseDay]
      .filter(Boolean)
      .join(" · ");

    return html`<article class="swiper-slide hero-slide">
  ${banner
    ? html`<img class="hero-backdrop is-banner" src="${banner}" alt="">`
    : poster && html`<img class="hero-backdrop" src="${poster}" alt="">`}
  <div class="hero-text">
    ${info ? html`<span class="chip">${info}</span>` : ""}
    <p class="hero-title">${anime.title}</p>
    <a class="button" href="/anime/${encodeURIComponent(anime.animeId)}">Lihat Episode</a>
  </div>
  ${poster ? html`<img class="hero-poster" src="${poster}" alt="">` : ""}
</article>`;
  });

  return html`<div class="hero">
  <div class="swiper hero-swiper">
    <div class="swiper-wrapper">${slides}</div>
    <div class="swiper-pagination"></div>
    <button type="button" class="swiper-button-prev" aria-label="Sebelumnya"></button>
    <button type="button" class="swiper-button-next" aria-label="Berikutnya"></button>
  </div>
</div>`;
}

// Isinya digandakan supaya putarannya tanpa jeda.
function marquee(animeList: T.ICompletedAnimeCard[]): Html {
  if (!animeList.length) return cardGrid([]);

  return html`<div class="marquee">
  <div class="marquee-track">
    <div class="marquee-group">${animeList.map((anime) => completedCard(anime))}</div>
    <div class="marquee-copy" aria-hidden="true">${animeList.map((anime) => completedCard(anime, -1))}</div>
  </div>
</div>`;
}

export function homeView(home: T.IHome, banners: (string | undefined)[] = []): string {
  const { ongoing, completed } = home;

  return layout({
    title: "Home",
    active: "/",
    body: html`<h1 class="sr-only">Streaming dan download anime subtitle Indonesia</h1>
${hero(featured(home), banners)}
${section("Sedang Tayang", cardGrid(ongoing.animeList.map(ongoingCard)), "/ongoing", "episode baru.")}
${section("Sudah Tamat", marquee(completed.animeList), "/selesai", "siap maraton.")}
${communitySection()}`,
  });
}
