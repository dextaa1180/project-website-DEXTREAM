import type * as T from "@interfaces/otakudesu.interface.js";
import { isBlockedUrl } from "../blocked.js";
import { section } from "../components.js";
import { html, safeUrl, type Html } from "../html.js";
import { layout } from "../layout.js";
import { downloadList, episodeLinks } from "./details.js";

// Tombol-tombol ini dipasangi klik oleh public/watch.js.
function serverButtons(qualityList: IQuality[]): Html {
  // Server tanpa judul atau id dibuang, begitu juga resolusi yang jadi kosong.
  const rows = qualityList.flatMap(({ title, serverList }) => {
    const buttons = (serverList ?? [])
      .filter((server) => server.title.trim() && server.serverId)
      .map(
        (server) =>
          html`<button type="button" data-server-id="${server.serverId}" aria-pressed="false">${server.title}</button>`
      );

    return buttons.length
      ? [
          html`<div class="server-row">
  <span>${title}</span>
  ${buttons}
</div>`,
        ]
      : [];
  });

  return rows.length
    ? html`<div class="servers">${rows}</div>`
    : html`<p class="empty">Belum ada pilihan server.</p>`;
}

function episodeLink(episode: T.ITextEpisodeCard | null, label: string): Html | "" {
  return episode?.episodeId
    ? html`<a href="/nonton/${encodeURIComponent(episode.episodeId)}">${label}</a>`
    : "";
}

export function watchView(episode: T.IEpisodeDetails): string {
  const title = episode.title || "Nonton";
  const url = safeUrl(episode.defaultStreamingUrl);
  // Host yang diblokir hanya menampilkan bingkai rusak, jadi public/watch.js mencari server lain.
  const video = isBlockedUrl(url) ? "" : url;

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
  ${serverButtons(episode.server.qualityList)}
  <nav class="pager" aria-label="Episode">
    ${episodeLink(episode.prevEpisode, "Episode Sebelumnya")}
    ${episode.animeId
      ? html`<a href="/anime/${encodeURIComponent(episode.animeId)}">Detail Anime</a>`
      : ""}
    ${episodeLink(episode.nextEpisode, "Episode Berikutnya")}
  </nav>
</div>
${section("Download", downloadList(episode.download.qualityList))}
${section("Daftar Episode", episodeLinks(episode.info.episodeList))}
<script type="module" src="/assets/watch.js"></script>`,
  });
}
