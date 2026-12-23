import { LRUCache } from "lru-cache";
import otakudesuConfig from "../configs/otakudesu.config.js";
import otakudesuParser from "../parsers/otakudesu.parser.js";
import otakudesuScraper from "../scrapers/otakudesu.scraper.js";
import { findBanners } from "./banners.js";
const { baseUrl } = otakudesuConfig;
const cache = new LRUCache({ max: 100, ttl: 1000 * 60 * 10 });
// Path, ref, dan sanitize harus sama dengan src/controllers/otakudesu.controller.ts.
// Path unik per halaman, jadi dipakai sebagai key cache. Kegagalan tidak disimpan.
async function scrape(pathname, parse, ref = baseUrl, sanitize = false) {
    const cached = cache.get(pathname);
    if (cached)
        return cached;
    const result = await parse(await otakudesuScraper.scrapeDOM(pathname, ref, sanitize));
    cache.set(pathname, result);
    return result;
}
function scrapePage(path, page, parseList) {
    const pathname = page > 1 ? `${path}page/${page}/` : path;
    return scrape(pathname, (document) => ({
        animeList: parseList(document),
        pagination: otakudesuParser.parsePagination(document),
    }));
}
export const otakudesuSource = {
    home: () => scrape("/", (document) => {
        const home = otakudesuParser.parseHome(document);
        // Halaman yang salah tetap lolos parseHome; jangan di-cache atau ditampilkan kosong.
        if (!home.ongoing.animeList.length && !home.completed.animeList.length) {
            throw { status: 502 };
        }
        return home;
    }, "https://google.com/"),
    schedule: () => scrape("/jadwal-rilis/", otakudesuParser.parseSchedules),
    allAnimes: () => scrape("/anime-list/", otakudesuParser.parseAllAnimes, baseUrl, true),
    genres: () => scrape("/genre-list/", otakudesuParser.parseAllGenres),
    ongoing: (page) => scrapePage("/ongoing-anime/", page, otakudesuParser.parseOngoingAnimes),
    completed: (page) => scrapePage("/complete-anime/", page, otakudesuParser.parseCompletedAnimes),
    byGenre: (genreId, page) => scrapePage(`/genres/${genreId}/`, page, otakudesuParser.parseAnimesByGenre),
    search: (q) => scrape(`/?s=${encodeURIComponent(q)}&post_type=anime`, (document) => {
        try {
            return otakudesuParser.parseSearchedAnimes(document);
        }
        catch (err) {
            // Parser melempar 404 kalau hasilnya kosong. 404 dari sumber tidak lewat sini.
            if (err?.status === 404)
                return [];
            throw err;
        }
    }),
    anime: (id) => scrape(`/anime/${id}/`, otakudesuParser.parseAnimeDetails),
    episode: (id) => {
        const pathname = `/episode/${id}/`;
        return scrape(pathname, (document) => otakudesuParser.parseEpisodeDetails(document, new URL(pathname, baseUrl).toString()));
    },
    batch: (id) => scrape(`/batch/${id}/`, otakudesuParser.parseBatchDetails),
    banners: findBanners,
};
