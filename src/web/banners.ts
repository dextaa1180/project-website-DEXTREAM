// Banner melebar untuk slider beranda. Sumber hanya menyediakan poster tegak,
// jadi banner diambil dari API publik AniList berdasarkan judul.
import { LRUCache } from "lru-cache";

const ENDPOINT = "https://graphql.anilist.co";
const IMAGE_ORIGIN = "https://s4.anilist.co/";
const FAILURE_TTL = 1000 * 60 * 5;

type Banners = (string | undefined)[];

const cache = new LRUCache<string, Promise<Banners>>({ max: 20, ttl: 1000 * 60 * 60 * 6 });

async function request(titles: string[]): Promise<Banners> {
  // satu permintaan untuk semua judul, supaya jauh dari batas permintaan AniList
  const variables = titles.map((_, i) => `$s${i}: String`).join(", ");
  const fields = titles
    .map((_, i) => `a${i}: Page(perPage: 1) { media(search: $s${i}, type: ANIME) { bannerImage } }`)
    .join(" ");
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query: `query (${variables}) { ${fields} }`,
      variables: Object.fromEntries(titles.map((title, i) => [`s${i}`, title])),
    }),
    signal: AbortSignal.timeout(3000),
  });

  if (!response.ok) throw new Error(`AniList ${response.status}`);

  const { data } = (await response.json()) as {
    data: Record<string, { media: { bannerImage: string | null }[] } | null>;
  };

  return titles.map((_, i) => {
    const url = data[`a${i}`]?.media[0]?.bannerImage;

    return url?.startsWith(IMAGE_ORIGIN) ? url : undefined;
  });
}

/** URL banner per judul, `undefined` kalau tidak ada. Tidak pernah gagal. */
export function findBanners(titles: string[]): Promise<Banners> {
  if (!titles.length) return Promise.resolve([]);

  const key = JSON.stringify(titles);
  let result = cache.get(key);

  if (!result) {
    result = request(titles).catch(() => {
      const empty: Banners = titles.map(() => undefined);

      cache.set(key, Promise.resolve(empty), { ttl: FAILURE_TTL });

      return empty;
    });
    cache.set(key, result);
  }

  return result;
}
