import type * as T from "@interfaces/otakudesu.interface.js";
import { animeCard, cardGrid, section } from "../components.js";
import { html, safeUrl, type Html } from "../html.js";
import { layout } from "../layout.js";

export function downloadList(qualityList: IQuality[]): Html {
  // Link yang bukan http/https dibuang, begitu juga resolusi yang jadi tanpa link.
  const rows = qualityList.flatMap((quality) => {
    const links = (quality.urlList ?? []).flatMap((link) => {
      const url = safeUrl(link.url);

      return url
        ? [
            html`<a href="${url}" target="_blank" rel="noopener noreferrer nofollow">${link.title || "Download"}</a>`,
          ]
        : [];
    });

    return links.length
      ? [
          html`<li>
  <strong>${quality.title}</strong>
  <span>${quality.size}</span>
  <div class="download-links">${links}</div>
</li>`,
        ]
      : [];
  });

  return rows.length
    ? html`<ul class="download-list">${rows}</ul>`
    : html`<p class="empty">Belum ada link download.</p>`;
}

export function episodeLinks(episodeList: T.ITextEpisodeCard[]): Html {
  const items = episodeList
    .filter((episode) => episode.episodeId)
    .map((episode) => {
      // Parser hanya menyisakan nomornya kalau judulnya memuat "Episode N".
      const title = /^\d+$/.test(episode.title) ? `Episode ${episode.title}` : episode.title;

      const date = episode.releaseDate
        ? html` <span class="episode-date">${episode.releaseDate}</span>`
        : "";

      return html`<li><a href="/nonton/${encodeURIComponent(episode.episodeId)}">${title}${date}</a></li>`;
    });

  return items.length
    ? html`<div class="episode-list"><ul class="link-list">${items}</ul></div>`
    : html`<p class="empty">Belum ada episode.</p>`;
}

// Poster di samping info dan genre; dipakai halaman detail dan batch.
function summary(o: {
  poster: string;
  info: [label: string, value: string][];
  genreList: T.ITextGenreCard[];
  action: Html | "";
}): Html {
  const poster = safeUrl(o.poster);

  return html`<div class="detail">
  <div class="poster">
    ${poster
      ? html`<img src="${poster}" alt="">`
      : html`<span class="card-noposter">Tanpa poster</span>`}
  </div>
  <div>
    <dl class="info">${o.info.map(
      ([label, value]) => html`<dt>${label}</dt><dd>${value || "-"}</dd>`
    )}</dl>
    <ul class="genre-list">${o.genreList.map(
      (genre) =>
        html`<li><a href="/genre/${encodeURIComponent(genre.genreId)}">${genre.title}</a></li>`
    )}</ul>
    ${o.action}
  </div>
</div>`;
}

function titled(title: string, body: Html): Html {
  return html`<div class="section">
  <div class="section-head">
    <h1>${title}</h1>
  </div>
  ${body}
</div>`;
}

export function detailView(anime: T.IAnimeDetails): string {
  const title = anime.title || "Detail Anime";
  const { paragraphList } = anime.synopsis;
  const batchId = anime.batch?.batchId;
  const recommended = anime.recommendedAnimeList.map((item) =>
    animeCard({
      href: `/anime/${encodeURIComponent(item.animeId)}`,
      title: item.title,
      poster: item.poster,
    })
  );

  return layout({
    title,
    body: html`${titled(
      title,
      summary({
        poster: anime.poster,
        info: [
          ["Judul Jepang", anime.japanese],
          ["Skor", anime.score],
          ["Tipe", anime.type],
          ["Status", anime.status],
          ["Episode", anime.episodes],
          ["Durasi", anime.duration],
          ["Tayang", anime.aired],
          ["Studio", anime.studios],
          ["Produser", anime.producers],
        ],
        genreList: anime.genreList,
        action: batchId
          ? html`<a class="button" href="/batch/${encodeURIComponent(batchId)}">Download Batch</a>`
          : "",
      })
    )}
${section(
  "Sinopsis",
  paragraphList.length
    ? html`${paragraphList.map((paragraph) => html`<p>${paragraph}</p>`)}`
    : html`<p class="empty">Belum ada sinopsis.</p>`
)}
${section("Daftar Episode", episodeLinks(anime.episodeList))}
${section("Rekomendasi", cardGrid(recommended))}`,
  });
}

export function batchView(batch: T.IBatchDetails): string {
  const title = batch.title || "Download Batch";
  const { formatList } = batch.download;

  return layout({
    title,
    body: html`${titled(
      title,
      summary({
        poster: batch.poster,
        info: [
          ["Judul Jepang", batch.japanese],
          ["Tipe", batch.type],
          ["Skor", batch.score],
          ["Episode", batch.episodes],
          ["Durasi", batch.duration],
          ["Tayang", batch.aired],
          ["Studio", batch.studios],
          ["Produser", batch.producers],
          ["Credit", batch.credit],
        ],
        genreList: batch.genreList,
        action: batch.animeId
          ? html`<a class="button" href="/anime/${encodeURIComponent(batch.animeId)}">Detail Anime</a>`
          : "",
      })
    )}
${formatList.length
  ? formatList.map((format) =>
      section(format.title || "Download", downloadList(format.qualityList))
    )
  : section("Download", downloadList([]))}`,
  });
}
