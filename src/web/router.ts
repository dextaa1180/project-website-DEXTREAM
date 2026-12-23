import express, {
  type NextFunction,
  type Request,
  type RequestHandler,
  type Response,
  type Router,
} from "express";
import type { ITextEpisodeCard } from "@interfaces/otakudesu.interface.js";
import { html } from "./html.js";
import { layout } from "./layout.js";
import type { AnimeSource } from "./source.js";
import { batchView, detailView } from "./views/details.js";
import { featured, homeView } from "./views/home.js";
import {
  animeListView,
  completedView,
  genresView,
  genreView,
  ongoingView,
  scheduleView,
  searchView,
} from "./views/lists.js";
import { watchView } from "./views/watch.js";

export function pageNumber(v: unknown): number {
  return typeof v === "string" && /^[1-9]\d{0,5}$/.test(v) ? Number(v) : 1;
}

/** Apakah `id` boleh disisipkan sebagai satu segmen path di alamat sumber. */
export function isSafeId(id: string): boolean {
  // Parser URL membuang tab/newline dan membaca "%2e" sebagai titik,
  // jadi ".%09." dan "%2e%2e" sama saja dengan "..".
  return id !== "" && !/[\/\\?#\x00-\x1f]/.test(id) && !/^(\.|%2e){1,2}$/i.test(id);
}

// ?q=a&q=b dibaca "a". Dipotong per karakter supaya emoji tidak terbelah.
function searchQuery(v: unknown): string {
  const first = Array.isArray(v) ? v[0] : v;

  if (typeof first !== "string") return "";

  return Array.from(first.trim()).slice(0, 50).join("").trim();
}

// Untuk halaman yang pasti ada di sumber. 404 di sini berarti sumbernya pindah (getHTML
// menjadikan redirect 404) atau berubah, bukan pengunjung yang salah alamat.
function mustExist<Data>(data: Promise<Data>): Promise<Data> {
  return data.catch((err) => {
    if (err?.status === 404) throw { status: 502 };

    throw err;
  });
}

const errorPages = {
  404: {
    title: "Tidak Ditemukan",
    message: "Halaman yang kamu cari tidak ditemukan. Periksa kembali alamatnya.",
  },
  500: {
    title: "Terjadi Kesalahan",
    message: "Terjadi kesalahan tak terduga",
  },
  502: {
    title: "Sumber Tidak Bisa Diakses",
    message: "Sumber sedang tidak bisa diakses. Coba lagi nanti.",
  },
};

function sendError(res: Response, status: keyof typeof errorPages): void {
  const { title, message } = errorPages[status];
  const body = html`<div class="panel">
  <h1>${title}</h1>
  <p>${message}</p>
  <p><a class="button" href="/">Kembali ke Home</a></p>
</div>`;

  res.set("Cache-Control", "no-store").status(status).send(layout({ title, body }));
}

// Scraper melempar { status } dari sumber; fetch yang gagal tersambung melempar TypeError.
function errorStatus(err: any): keyof typeof errorPages {
  // URIError: alamat dengan %-encoding rusak, dilempar Express.
  if (err instanceof URIError || err?.status === 404) return 404;
  if (typeof err?.status === "number") return 502;
  if (err instanceof TypeError && err.message === "fetch failed") return 502;

  return 500;
}

// Daftar episode yang lengkap ada di halaman anime. Sifatnya pelengkap: kalau gagal atau
// lama, halaman nonton memakai daftar dari halaman episode.
async function animeEpisodes(
  source: AnimeSource,
  animeId: string
): Promise<ITextEpisodeCard[]> {
  if (!isSafeId(animeId)) return [];

  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(reject, 3000);
  });

  try {
    return (await Promise.race([source.anime(animeId), timeout])).episodeList;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

function page(render: (req: Request) => Promise<string>): RequestHandler {
  return (req, res, next) => {
    render(req)
      .then((body) => res.send(body))
      .catch(next);
  };
}

// Halaman ber-id: id yang tidak aman dibalas 404 tanpa menyentuh sumber.
function idPage(
  param: string,
  render: (id: string, req: Request) => Promise<string>
): RequestHandler {
  return page(async (req) => {
    const id = req.params[param] ?? "";

    if (!isSafeId(id)) throw { status: 404 };

    return render(id, req);
  });
}

export function createWebRouter(source: AnimeSource): Router {
  const router = express.Router();

  router.get(
    "/",
    page(async () => {
      const home = await mustExist(source.home());
      // banner hanya hiasan: gagal mengambilnya tidak boleh menggagalkan beranda
      const banners = await source
        .banners(featured(home).map((anime) => anime.title))
        .catch(() => []);

      return homeView(home, banners);
    })
  );

  router.get(
    "/daftar-anime",
    page(async () => animeListView(await mustExist(source.allAnimes())))
  );

  router.get(
    "/jadwal",
    page(async () => scheduleView(await mustExist(source.schedule())))
  );

  // Halaman kedua dan seterusnya bisa memang tidak ada, jadi tetap 404.
  router.get(
    "/ongoing",
    page(async (req) => {
      const number = pageNumber(req.query.page);
      const data = source.ongoing(number);

      return ongoingView(await (number === 1 ? mustExist(data) : data));
    })
  );

  router.get(
    "/selesai",
    page(async (req) => {
      const number = pageNumber(req.query.page);
      const data = source.completed(number);

      return completedView(await (number === 1 ? mustExist(data) : data));
    })
  );

  router.get(
    "/genre",
    page(async () => genresView(await mustExist(source.genres())))
  );

  router.get(
    "/genre/:genreId",
    idPage("genreId", async (genreId, req) =>
      genreView(genreId, await source.byGenre(genreId, pageNumber(req.query.page)))
    )
  );

  router.get(
    "/anime/:animeId",
    idPage("animeId", async (id) => detailView(await source.anime(id)))
  );

  router.get(
    "/nonton/:episodeId",
    idPage("episodeId", async (id) => {
      const episode = await source.episode(id);

      return watchView(episode, await animeEpisodes(source, episode.animeId));
    })
  );

  router.get(
    "/batch/:batchId",
    idPage("batchId", async (id) => batchView(await source.batch(id)))
  );

  router.get(
    "/cari",
    page(async (req) => {
      const q = searchQuery(req.query.q);

      return searchView(q, q ? await mustExist(source.search(q)) : []);
    })
  );

  router.use((req, res, next) => {
    res.vary("Accept");

    if (req.accepts(["json", "html"]) !== "html") return next();

    sendError(res, 404);
  });

  router.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(err);

    const status = errorStatus(err);

    if (status === 500) console.error(err);

    sendError(res, status);
  });

  return router;
}
