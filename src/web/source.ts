import { LRUCache } from "lru-cache";
import type { HTMLElement } from "node-html-parser";
import otakudesuConfig from "@configs/otakudesu.config.js";
import type * as T from "@interfaces/otakudesu.interface.js";
import otakudesuParser from "@parsers/otakudesu.parser.js";
import otakudesuScraper from "@scrapers/otakudesu.scraper.js";
import { findBanners } from "./banners.js";

export interface IAnimePage<Card> {
  animeList: Card[];
  pagination: IPagination | undefined;
}

/** Data yang dibutuhkan halaman web; di test diganti data palsu. */
export interface AnimeSource {
  home(): Promise<T.IHome>;
  schedule(): Promise<T.IScheduleCollection[]>;
  allAnimes(): Promise<T.IAnimeCollection[]>;
  genres(): Promise<T.ITextGenreCard[]>;
  ongoing(page: number): Promise<IAnimePage<T.IOngoingAnimeCard>>;
  completed(page: number): Promise<IAnimePage<T.ICompletedAnimeCard>>;
  byGenre(genreId: string, page: number): Promise<IAnimePage<T.IGenreFilteredAnimeCard>>;
  search(q: string): Promise<T.ISearchedAnimeCard[]>;
  anime(id: string): Promise<T.IAnimeDetails>;
  episode(id: string): Promise<T.IEpisodeDetails>;
  batch(id: string): Promise<T.IBatchDetails>;
  /** banner melebar per judul; `undefined` kalau tidak ada */
  banners(titles: string[]): Promise<(string | undefined)[]>;
}

const { baseUrl } = otakudesuConfig;
const cache = new LRUCache<string, object>({ max: 100, ttl: 1000 * 60 * 10 });

// Path, ref, dan sanitize harus sama dengan src/controllers/otakudesu.controller.ts.
// Path unik per halaman, jadi dipakai sebagai key cache. Kegagalan tidak disimpan.
async function scrape<Result extends object>(
  pathname: string,
  parse: (document: HTMLElement) => Result | Promise<Result>,
  ref: string = baseUrl,
  sanitize = false
): Promise<Result> {
  const cached = cache.get(pathname) as Result | undefined;

  if (cached) return cached;

  const result = await parse(await otakudesuScraper.scrapeDOM(pathname, ref, sanitize));

  cache.set(pathname, result);

  return result;
}

function scrapePage<Card>(
  path: string,
  page: number,
  parseList: (document: HTMLElement) => Card[]
): Promise<IAnimePage<Card>> {
  const pathname = page > 1 ? `${path}page/${page}/` : path;

  return scrape(pathname, (document) => ({
    animeList: parseList(document),
    pagination: otakudesuParser.parsePagination(document),
  }));
}

export const otakudesuSource: AnimeSource = {
  home: () =>
    scrape(
      "/",
      (document) => {
        const home = otakudesuParser.parseHome(document);

        // Halaman yang salah tetap lolos parseHome; jangan di-cache atau ditampilkan kosong.
        if (!home.ongoing.animeList.length && !home.completed.animeList.length) {
          throw { status: 502 };
        }

        return home;
      },
      "https://google.com/"
    ),
  schedule: () => scrape("/jadwal-rilis/", otakudesuParser.parseSchedules),
  allAnimes: () => scrape("/anime-list/", otakudesuParser.parseAllAnimes, baseUrl, true),
  genres: () => scrape("/genre-list/", otakudesuParser.parseAllGenres),
  ongoing: (page) => scrapePage("/ongoing-anime/", page, otakudesuParser.parseOngoingAnimes),
  completed: (page) => scrapePage("/complete-anime/", page, otakudesuParser.parseCompletedAnimes),
  byGenre: (genreId, page) =>
    scrapePage(`/genres/${genreId}/`, page, otakudesuParser.parseAnimesByGenre),
  search: (q) =>
    scrape(`/?s=${encodeURIComponent(q)}&post_type=anime`, (document) => {
      try {
        return otakudesuParser.parseSearchedAnimes(document);
      } catch (err: any) {
        // Parser melempar 404 kalau hasilnya kosong. 404 dari sumber tidak lewat sini.
        if (err?.status === 404) return [];

        throw err;
      }
    }),
  anime: (id) => scrape(`/anime/${id}/`, otakudesuParser.parseAnimeDetails),
  episode: (id) => {
    const pathname = `/episode/${id}/`;

    return scrape(pathname, (document) =>
      otakudesuParser.parseEpisodeDetails(document, new URL(pathname, baseUrl).toString())
    );
  },
  batch: (id) => scrape(`/batch/${id}/`, otakudesuParser.parseBatchDetails),
  banners: findBanners,
};
