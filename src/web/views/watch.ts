import type * as T from "@interfaces/otakudesu.interface.js";
import { isBlockedUrl } from "../blocked.js";
import { section } from "../components.js";
import { html, safeUrl, type Html } from "../html.js";
import { layout } from "../layout.js";
import { downloadList, episodeLinks } from "./details.js";

// Vidhide membuka tab iklan, dan menolak diputar di iframe yang popup-nya diblokir.
// Jadi hanya dipakai kalau tidak ada server lain yang bisa diputar di sini.
const AD_SERVER = /vidhide/i;
const AD_HOST = /(^|\.)odvidhide\.com$/;
const PLAYABLE_SERVER = /mega|filedon|abyss|blog/i;

function hasAlternative(qualityList: IQuality[]): boolean {
  return qualityList.some(({ serverList }) =>
    (serverList ?? []).some((server) => server.serverId && PLAYABLE_SERVER.test(server.title))
  );
}

function isAdUrl(url: string): boolean {
  return url !== "" && AD_HOST.test(new URL(url).hostname);
}

// Tombol-tombol ini dipasangi klik oleh public/watch.js.
function serverButtons(qualityList: IQuality[], hideAds: boolean): Html {
  // Server tanpa judul atau id dibuang, begitu juga resolusi yang jadi kosong.
  const rows = qualityList.flatMap(({ title, serverList }) => {
    const buttons = (serverList ?? [])
      .filter((server) => server.title.trim() && server.serverId)
      .filter((server) => !(hideAds && AD_SERVER.test(server.title)))
      .map(
        (server) =>
          html`<button type="button" data-server-id="${server.serverId}" aria-pressed="false">${server.title}</button>`
      );

    // "Mirror 480p" cukup ditulis "480p"
    const quality = title.trim().replace(/^mirror\s+/i, "");

    return buttons.length
      ? [
          html`<div class="server-row">
  <span>${quality}</span>
  <div class="server-options" role="group" aria-label="${quality}">${buttons}</div>
</div>`,
        ]
      : [];
  });

  return rows.length
    ? html`<div class="servers">
  <p class="servers-title">Pilih server video</p>
  ${rows}
</div>`
    : html`<p class="empty">Belum ada pilihan server.</p>`;
}

function episodeLink(
  episode: T.ITextEpisodeCard | null,
  side: "prev" | "next",
  label: string
): Html | "" {
  return episode?.episodeId
    ? html`<a class="episode-${side}" href="/nonton/${encodeURIComponent(episode.episodeId)}"><span><small>Episode</small> <strong>${label}</strong></span></a>`
    : "";
}

// `animeEpisodes`: daftar dari halaman anime. Lebih lengkap daripada daftar di halaman
// episode, dan memuat tanggal upload. Isinya hanya episode yang sudah dirilis sumber.
export function watchView(
  episode: T.IEpisodeDetails,
  animeEpisodes: T.ITextEpisodeCard[] = []
): string {
  const episodeList = animeEpisodes.length ? animeEpisodes : episode.info.episodeList;
  const title = episode.title || "Nonton";
  const url = safeUrl(episode.defaultStreamingUrl);
  const hideAds = hasAlternative(episode.server.qualityList);
  // Host yang diblokir hanya menampilkan bingkai rusak, jadi public/watch.js mencari server lain.
  const video = isBlockedUrl(url) || (hideAds && isAdUrl(url)) ? "" : url;

  return layout({
    title,
    // iframe selalu ada supaya server lain tetap bisa dipasang walau video bawaan kosong.
    body: html`<div class="section">
  <div class="section-head">
    <h1>${title}</h1>
  </div>
  <div class="player">
    <iframe title="Pemutar video" allowfullscreen ${video ? html`src="${video}"` : "hidden"}></iframe>
    ${video
      ? ""
      : html`<p class="empty">Video belum tersedia. Pilih server lain atau pakai link download.</p>
    <noscript><p class="empty">Video di halaman ini butuh JavaScript. Aktifkan JavaScript, atau pakai link download di bawah.</p></noscript>`}
  </div>
  <p class="server-status" role="status"></p>
  ${serverButtons(episode.server.qualityList, hideAds)}
  <nav class="episode-nav" aria-label="Episode">
    ${episodeLink(episode.prevEpisode, "prev", "Sebelumnya")}
    ${episode.animeId
      ? html`<a class="episode-detail" href="/anime/${encodeURIComponent(episode.animeId)}"><span class="icon icon-list-ul"></span>Detail Anime</a>`
      : ""}
    ${episodeLink(episode.nextEpisode, "next", "Berikutnya")}
  </nav>
</div>
${section("Download", downloadList(episode.download.qualityList))}
${section("Daftar Episode", episodeLinks(episodeList))}
<script type="module" src="/assets/watch.js"></script>`,
  });
}
