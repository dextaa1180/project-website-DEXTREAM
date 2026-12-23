import { animeCard, cardGrid, completedCard, ongoingCard, pager, section } from "../components.js";
import { html } from "../html.js";
import { layout } from "../layout.js";
// Kerangka semua halaman daftar: satu h1, lalu isinya.
function listPage(o) {
    return layout({
        ...o,
        body: html `<div class="section">
  <div class="section-head">
    <h1>${o.title}</h1>
  </div>
  ${o.body}
</div>`,
    });
}
function animeLinks(animeList) {
    return animeList.length
        ? html `<ul class="link-list">${animeList.map((anime) => html `<li><a href="/anime/${encodeURIComponent(anime.animeId)}">${anime.title}</a></li>`)}</ul>`
        : html `<p class="empty">Belum ada anime di sini.</p>`;
}
export function animeListView(collections) {
    return listPage({
        title: "Daftar Anime",
        active: "/daftar-anime",
        body: html `${collections.map((group) => section(group.startWith, animeLinks(group.animeList)))}`,
    });
}
export function scheduleView(days) {
    return listPage({
        title: "Jadwal Rilis",
        active: "/jadwal",
        body: html `${days.map((day) => section(day.title, animeLinks(day.animeList)))}`,
    });
}
export function ongoingView({ animeList, pagination }) {
    return listPage({
        title: "On-Going Anime",
        active: "/ongoing",
        body: html `${cardGrid(animeList.map(ongoingCard))}${pager("/ongoing", pagination)}`,
    });
}
export function completedView({ animeList, pagination, }) {
    return listPage({
        title: "Anime Selesai",
        active: "/selesai",
        body: html `${cardGrid(animeList.map(completedCard))}${pager("/selesai", pagination)}`,
    });
}
export function genresView(genres) {
    return listPage({
        title: "Daftar Genre",
        active: "/genre",
        body: html `<ul class="genre-list">${genres.map((genre) => html `<li><a href="/genre/${encodeURIComponent(genre.genreId)}">${genre.title}</a></li>`)}</ul>`,
    });
}
export function genreView(genreId, { animeList, pagination }) {
    // Data daftar tidak membawa nama genre, jadi diambil dari genre milik anime di dalamnya.
    const genre = animeList
        .flatMap((anime) => anime.genreList)
        .find((item) => item.genreId === genreId);
    const cards = animeList.map((anime) => animeCard({
        href: `/anime/${encodeURIComponent(anime.animeId)}`,
        title: anime.title,
        poster: anime.poster,
        // Sumber mengisi "Unknown" atau "Eps" kalau jumlahnya belum diketahui.
        topLeft: /^\d+$/.test(anime.episodes) ? `${anime.episodes} Episode` : undefined,
        date: anime.season,
        badge: anime.score && `★ ${anime.score}`,
    }));
    return listPage({
        title: `Genre: ${genre?.title ?? genreId}`,
        active: "/genre",
        body: html `${cardGrid(cards)}${pager(`/genre/${encodeURIComponent(genreId)}`, pagination)}`,
    });
}
// Di hasil pencarian, sumber menyertakan labelnya: "Status : Ongoing", "Rating : 8.10".
const withoutLabel = (text) => text.replace(/^[^:]*:\s*/, "");
export function searchView(q, animeList) {
    if (!q) {
        return listPage({
            title: "Cari Anime",
            body: html `<p class="empty">Ketik judul anime di kotak cari.</p>`,
        });
    }
    const cards = animeList.map((anime) => {
        const score = withoutLabel(anime.score);
        return animeCard({
            href: `/anime/${encodeURIComponent(anime.animeId)}`,
            title: anime.title,
            poster: anime.poster,
            topLeft: withoutLabel(anime.status),
            badge: score && `★ ${score}`,
        });
    });
    return listPage({
        title: `Hasil pencarian: ${q}`,
        query: q,
        body: cards.length
            ? cardGrid(cards)
            : html `<p class="empty">Tidak ada anime yang cocok.</p>`,
    });
}
