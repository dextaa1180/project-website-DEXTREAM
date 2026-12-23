import assert from "node:assert/strict";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { parse } from "node-html-parser";
import otakudesuExtraParser from "../../src/parsers/extra/otakudesu.extra.parser.js";
import { createApp } from "../../src/app.js";
import { findBanners } from "../../src/web/banners.js";
import { communitySection } from "../../src/web/community.js";
import { animeCard, cardGrid, pager } from "../../src/web/components.js";
import { html } from "../../src/web/html.js";
import { otakudesuSource, type AnimeSource } from "../../src/web/source.js";
import { fakeSource } from "./fake-source.js";

const browser = { headers: { Accept: "text/html,*/*;q=0.8" } };
const footerText = "All rights reserved © Copyrights 2026. Dibuat sambil ngopi oleh Team Dextream &amp; NgetehSkuy";

async function start(source: AnimeSource) {
  const server = createApp(source).listen(0);
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;

  return { server, base: `http://127.0.0.1:${port}` };
}

function stop(server: Server) {
  server.closeAllConnections();
  server.close();
}

let main: { server: Server; base: string };

before(async () => {
  main = await start(fakeSource());
});
after(() => stop(main.server));

const get = (path: string, init?: RequestInit) => fetch(main.base + path, init);

test("/ untuk browser membalas HTML home", async () => {
  const r = await get("/", browser);
  assert.equal(r.status, 200);
  assert.match(r.headers.get("content-type")!, /text\/html/);
  assert.match(r.headers.get("vary")!, /Accept/);
  const body = await r.text();
  for (const s of [
    "<title>Home | DEXTREAM</title>",
    'name="viewport"',
    "Sedang Tayang",
    'href="/anime/contoh-ongoing"',
    'href="/anime/contoh-selesai"',
    "Episode 5",
    "Senin",
    "12 Episode",
    "8.50",
    'href="/daftar-anime"',
    'href="/jadwal"',
    'href="/ongoing"',
    'href="/selesai"',
    'href="/genre"',
    'action="/cari"',
    'name="q"',
    'maxlength="50"',
    'href="/assets/app.css"',
    'src="/assets/app.js"',
    'href="/assets/favicon.png"',
    'src="/assets/logo.png"',
    "family=Plus+Jakarta+Sans",
    "family=Fraunces",
    footerText,
  ])
    assert.ok(body.includes(s), s);
});

test("/ untuk client API tetap JSON", async () => {
  for (const init of [undefined, { headers: { Accept: "application/json" } }]) {
    const r = await get("/", init);
    assert.match(r.headers.get("content-type")!, /application\/json/);
    assert.match(r.headers.get("vary")!, /Accept/);
    const j = (await r.json()) as { data: { routes: { path: string }[] } };
    assert.deepEqual(
      j.data.routes.map((x) => x.path),
      ["/otakudesu", "/kuramanime", "/oploverz"]
    );
  }
});

test("endpoint JSON tetap JSON walau diminta browser", async () => {
  const r = await get("/otakudesu", browser);
  assert.equal(r.status, 200);
  assert.match(r.headers.get("content-type")!, /application\/json/);
});

test("sumber gagal menampilkan halaman error", async (t) => {
  const logged = t.mock.method(console, "error", () => {});
  const secret = new Error("rahasia internal");
  const notFound =
    "Halaman yang kamu cari tidak ditemukan. Periksa kembali alamatnya.";
  const unavailable = "Sumber sedang tidak bisa diakses. Coba lagi nanti.";
  const cases: [unknown, number, string][] = [
    [{ status: 404 }, 502, unavailable],
    [{ status: 403 }, 502, unavailable],
    [new TypeError("fetch failed"), 502, unavailable],
    [Object.assign(new URIError("Failed to decode param"), { status: 400 }), 404, notFound],
    [secret, 500, "Terjadi kesalahan tak terduga"],
  ];

  for (const [error, status, text] of cases) {
    const { server, base } = await start(
      fakeSource({
        home: async () => {
          throw error;
        },
      })
    );

    try {
      const r = await fetch(base + "/", browser);
      assert.equal(r.status, status);
      assert.match(r.headers.get("content-type")!, /text\/html/);
      assert.equal(r.headers.get("cache-control"), "no-store");
      const body = await r.text();
      assert.ok(body.includes("DEXTREAM"));
      assert.ok(body.includes(text), text);
      assert.ok(!body.includes("rahasia internal"));
      assert.ok(!body.includes("    at "), "tanpa stack trace");
    } finally {
      stop(server);
    }
  }

  // hanya kesalahan tak terduga yang dicatat
  assert.deepEqual(
    logged.mock.calls.map((call) => call.arguments),
    [[secret]]
  );
});

test("alamat tak dikenal: 404 HTML untuk browser", async () => {
  const r = await get("/tidak-ada", browser);
  assert.equal(r.status, 404);
  assert.match(r.headers.get("content-type")!, /text\/html/);
  assert.equal(r.headers.get("cache-control"), "no-store");
  assert.equal((await get("/", browser)).headers.get("cache-control"), "public, max-age=60");
  const body = await r.text();
  assert.ok(body.includes("<title>Tidak Ditemukan | DEXTREAM</title>"));
  assert.ok(body.includes("Halaman yang kamu cari tidak ditemukan."));

  const api = await get("/tidak-ada");
  assert.equal(api.status, 404);
  assert.ok(!(await api.text()).includes("DEXTREAM"));
});

test("aset tersaji", async () => {
  const css = await get("/assets/app.css");
  assert.equal(css.status, 200);
  assert.match(css.headers.get("content-type")!, /text\/css/);
  const styles = (await css.text()).toLowerCase();
  // warna logo dan komponen yang ditulis di styles/app.css ikut ter-compile
  for (const s of ["#5cc8ec", ".card-grid", ".hero", ".splash", "prefers-reduced-motion"])
    assert.ok(styles.includes(s), s);

  const scripts = ["app.js", "watch.js", "switcher.js"].concat(
    ["alpine.js", "swiper.js", "gsap.js", "scrolltrigger.js"].map((name) => `vendor/${name}`)
  );
  for (const name of scripts) {
    const r = await get(`/assets/${name}`);
    assert.equal(r.status, 200, name);
    assert.match(r.headers.get("content-type")!, /javascript/);
  }

  assert.equal((await get("/assets/vendor/icons/instagram.svg")).status, 200);

  // CSS Swiper tanpa layer akan selalu mengalahkan gaya slider kita, jadi ikut di-compile
  // ke layer "vendor" dan tidak dimuat terpisah
  // scroll halus dari CSS bentrok dengan ScrollTrigger: lompatan ke #komunitas bisa terhenti
  assert.ok(!/scroll-behavior:\s*smooth/.test(styles));

  assert.match(styles, /@layer vendor\{[^]*?\.swiper-slide/);
  assert.ok(!(await (await get("/", browser)).text()).includes("swiper.css"));

  for (const path of ["/assets/favicon.png", "/assets/logo.png"]) {
    const image = await get(path);
    assert.equal(image.status, 200, path);
    assert.match(image.headers.get("content-type")!, /image\/png/);
  }
});

test("kartu: teks di-escape, poster non-http dibuang", () => {
  const card = animeCard({
    href: "/anime/x",
    title: '<script>alert("x")</script>',
    poster: "javascript:alert(1)",
  }).value;
  assert.ok(card.includes("&lt;script&gt;"));
  assert.ok(!card.includes("<script>"));
  assert.ok(!card.includes("javascript:"));
  assert.ok(!card.includes("<img"));

  const withPoster = animeCard({
    href: "/anime/x",
    title: "X",
    poster: "https://example.test/a.jpg",
  }).value;
  assert.ok(withPoster.includes('src="https://example.test/a.jpg"'));
});

test("grid kosong punya keterangan", () => {
  assert.ok(cardGrid([]).value.includes("Belum ada anime di sini."));
  assert.ok(!cardGrid([html`<a></a>`]).value.includes("Belum ada"));
});

test("pager memakai prevPage dan nextPage", () => {
  const p = {
    currentPage: 2,
    prevPage: 1,
    hasPrevPage: true,
    nextPage: 3,
    hasNextPage: true,
    totalPages: 3,
  };
  const out = pager("/ongoing", p).value;
  assert.ok(out.includes('href="/ongoing?page=1"'));
  assert.ok(out.includes('href="/ongoing?page=3"'));
  assert.equal(pager("/ongoing", undefined).value, "");
  assert.equal(
    pager("/ongoing", { ...p, prevPage: null, nextPage: null }).value,
    ""
  );
});

test("sumber Otakudesu: kata kunci di-encode, hasil di-cache, gagal tidak di-cache", async (t) => {
  const page = `<ul class="chivsrc"><li><img src="https://example.test/p.jpg">
    <h2><a href="https://example.test/anime/x/">X</a></h2>
    <div class="set"></div><div class="set">Status</div><div class="set">Skor</div></li></ul>`;
  const urls: string[] = [];
  let fail = true;

  t.mock.method(globalThis, "fetch", async (url: URL) => {
    urls.push(url.toString());

    return fail ? new Response("", { status: 503 }) : new Response(page);
  });

  await assert.rejects(otakudesuSource.search("a&b #c"), { status: 503 });
  fail = false;
  assert.equal((await otakudesuSource.search("a&b #c"))[0]?.animeId, "x");
  assert.equal((await otakudesuSource.search("a&b #c"))[0]?.animeId, "x");

  assert.equal(urls.length, 2);
  assert.equal(new URL(urls[0]!).searchParams.get("s"), "a&b #c");
  assert.equal(new URL(urls[0]!).searchParams.get("post_type"), "anime");
});

// ---------- halaman daftar ----------

const prompt = "Ketik judul anime di kotak cari.";
const noMatchText = "Tidak ada anime yang cocok.";

async function withSource(
  overrides: Partial<AnimeSource>,
  run: (get: (path: string) => Promise<{ status: number; body: string }>) => Promise<void>
) {
  const { server, base } = await start(fakeSource(overrides));

  try {
    await run(async (path) => {
      const r = await fetch(base + path, browser);

      return { status: r.status, body: await r.text() };
    });
  } finally {
    stop(server);
  }
}

test("setiap halaman daftar tampil", async () => {
  // [alamat, judul halaman, link dari data palsu, menu aktif]
  const pages: [string, string, string, string | undefined][] = [
    ["/daftar-anime", "Daftar Anime", "/anime/contoh-ongoing", "/daftar-anime"],
    ["/jadwal", "Jadwal Rilis", "/anime/contoh-ongoing", "/jadwal"],
    ["/ongoing", "On-Going Anime", "/anime/contoh-ongoing", "/ongoing"],
    ["/selesai", "Anime Selesai", "/anime/contoh-selesai", "/selesai"],
    ["/genre", "Daftar Genre", "/genre/action", "/genre"],
    ["/genre/action", "Genre: Action", "/anime/contoh-selesai", "/genre"],
    ["/cari?q=contoh", "Hasil pencarian: contoh", "/anime/contoh-ongoing", undefined],
  ];

  for (const [path, title, link, active] of pages) {
    const r = await get(path, browser);
    assert.equal(r.status, 200, path);
    assert.match(r.headers.get("content-type")!, /text\/html/);
    const body = await r.text();
    assert.ok(body.includes(`<h1>${title}</h1>`), `${path}: ${title}`);
    assert.equal(body.match(/<h1[ >]/g)?.length, 1, `${path}: satu h1`);
    assert.ok(body.includes(`<title>${title} | DEXTREAM</title>`), path);
    assert.ok(body.includes(`href="${link}"`), `${path}: ${link}`);

    if (active) assert.ok(body.includes(`href="${active}" aria-current="page"`), path);
    else assert.ok(!body.includes('aria-current="page"'), path);
  }
});

test("daftar anime dan jadwal dikelompokkan", async () => {
  assert.ok((await (await get("/daftar-anime", browser)).text()).includes("<h2>C</h2>"));
  assert.ok((await (await get("/jadwal", browser)).text()).includes("<h2>Senin</h2>"));
});

test("page tidak valid jadi 1", async () => {
  const seen: number[] = [];
  const record = async (page: number) => {
    seen.push(page);

    return { animeList: [], pagination: undefined };
  };
  const cases: [string, number][] = [
    ["", 1],
    ["?page=2", 2],
    ["?page=999999", 999999],
    ["?page=1000000", 1],
    ["?page=abc", 1],
    ["?page=-1", 1],
    ["?page=0", 1],
    ["?page=02", 1],
    ["?page=1.5", 1],
    ["?page=2&page=3", 1],
  ];

  await withSource(
    { ongoing: record, completed: record, byGenre: (_id, page) => record(page) },
    async (get) => {
      for (const path of ["/ongoing", "/selesai", "/genre/action"]) {
        for (const [query, expected] of cases) {
          seen.length = 0;
          assert.equal((await get(path + query)).status, 200, path + query);
          assert.deepEqual(seen, [expected], path + query);
        }
      }
    }
  );
});

test("pager memakai nextPage", async () => {
  for (const path of ["/ongoing", "/selesai", "/genre/action"]) {
    const body = await (await get(path, browser)).text();
    assert.ok(body.includes(`href="${path}?page=2"`), path);
  }
});

test("kata kunci sampai utuh", async () => {
  const seen: string[] = [];

  await withSource(
    {
      search: async (q) => {
        seen.push(q);

        return [];
      },
    },
    async (get) => {
      const { status, body } = await get("/cari?q=a%26b%23+c");
      assert.equal(status, 200);
      assert.deepEqual(seen, ["a&b# c"]);
      assert.ok(body.includes('value="a&amp;b# c"'), "kata kunci tetap di kotak cari");

      await get("/cari?q=%20%20naruto%20%20");
      assert.equal(seen[1], "naruto");
    }
  );
});

test("q kosong, spasi, atau ganda", async () => {
  const seen: string[] = [];

  await withSource(
    {
      search: async (q) => {
        seen.push(q);

        return [];
      },
    },
    async (get) => {
      for (const path of ["/cari", "/cari?q=", "/cari?q=%20%20", "/cari?q[x]=1"]) {
        const { status, body } = await get(path);
        assert.equal(status, 200, path);
        assert.ok(body.includes("<h1>Cari Anime</h1>"), path);
        assert.ok(body.includes(prompt), path);
      }

      assert.deepEqual(seen, []);
      assert.equal((await get("/cari?q=a&q=b")).status, 200);
      assert.deepEqual(seen, ["a"]);
    }
  );
});

test("q lebih dari 50 karakter dipotong", async () => {
  const seen: string[] = [];

  await withSource(
    {
      search: async (q) => {
        seen.push(q);

        return [];
      },
    },
    async (get) => {
      await get(`/cari?q=${"a".repeat(60)}`);
      assert.equal(seen[0], "a".repeat(50));

      // emoji di batas potong tidak boleh terbelah jadi surrogate tunggal
      await get(`/cari?q=${"a".repeat(49)}${encodeURIComponent("😀😀")}`);
      assert.equal(seen[1], "a".repeat(49) + "😀");
    }
  );
});

test("hasil kosong", async (t) => {
  t.mock.method(console, "error", () => {});

  const cases: [AnimeSource["search"], number, string][] = [
    [async () => [], 200, noMatchText],
    // 404 yang sampai ke router berarti sumber pindah atau tidak terjangkau
    [async () => Promise.reject({ status: 404 }), 502, "Sumber sedang tidak bisa diakses."],
    [async () => Promise.reject({ status: 403 }), 502, "Sumber sedang tidak bisa diakses."],
    [async () => Promise.reject(new Error("rahasia")), 500, "Terjadi kesalahan tak terduga"],
  ];

  for (const [search, expected, text] of cases) {
    await withSource({ search }, async (get) => {
      const { status, body } = await get("/cari?q=x");
      assert.equal(status, expected);
      assert.ok(body.includes(text), text);
    });
  }
});

test("sumber Otakudesu: tanpa hasil jadi daftar kosong, redirect tetap gagal", async (t) => {
  let response = () => new Response("", { status: 301 });

  t.mock.method(globalThis, "fetch", async () => response());

  await assert.rejects(otakudesuSource.search("pindah"), { status: 404 });

  // 200 dengan isi kosong juga bukan "tidak ada hasil"
  response = () => new Response("");
  await assert.rejects(otakudesuSource.search("kosong"), { status: 404 });

  response = () => new Response('<ul class="chivsrc"></ul>');
  assert.deepEqual(await otakudesuSource.search("tidak-ada"), []);
});

test("sumber Otakudesu: home tanpa anime sama sekali gagal dan tidak di-cache", async (t) => {
  let page = "<html><body>domain diparkir</body></html>";

  t.mock.method(globalThis, "fetch", async () => new Response(page));

  await assert.rejects(otakudesuSource.home(), { status: 502 });

  // salah satu daftar berisi sudah cukup
  page = `<div class="venz"><ul></ul></div><div class="venz"><ul><li>
    <h2 class="jdlflm">X</h2><div class="thumb"><a href="https://example.test/anime/x/"></a></div>
    </li></ul></div>`;
  assert.equal((await otakudesuSource.home()).completed.animeList.length, 1);
});

test("halaman yang selalu ada: 404 dari sumber berarti sumber tidak bisa diakses", async () => {
  const gone = async () => Promise.reject({ status: 404 });

  await withSource(
    {
      home: gone,
      allAnimes: gone,
      schedule: gone,
      ongoing: gone,
      completed: gone,
      genres: gone,
    },
    async (get) => {
      for (const path of [
        "/",
        "/daftar-anime",
        "/jadwal",
        "/genre",
        "/ongoing",
        "/ongoing?page=1",
        "/ongoing?page=abc",
        "/selesai",
        "/selesai?page=1",
      ]) {
        const { status, body } = await get(path);
        assert.equal(status, 502, path);
        assert.ok(body.includes("Sumber sedang tidak bisa diakses."), path);
      }
    }
  );
});

test("genre tak dikenal dan halaman kedua dan seterusnya tetap 404", async () => {
  const gone = async () => Promise.reject({ status: 404 });

  await withSource({ ongoing: gone, completed: gone, byGenre: gone }, async (get) => {
    for (const path of [
      "/ongoing?page=2",
      "/selesai?page=999",
      "/genre/action",
      "/genre/action?page=2",
    ]) {
      const { status, body } = await get(path);
      assert.equal(status, 404, path);
      assert.ok(body.includes("Halaman yang kamu cari tidak ditemukan."), path);
    }
  });
});

test("id tidak aman", async () => {
  const seen: string[] = [];

  await withSource(
    {
      byGenre: async (genreId) => {
        seen.push(genreId);

        return { animeList: [], pagination: undefined };
      },
    },
    async (get) => {
      for (const id of [
        "a%3Fb",
        "a%23b",
        "a%2Fb",
        "a%5Cb",
        // bagi parser URL, keduanya sama dengan ".."
        "%252e%252E",
        ".%09.",
      ]) {
        const { status, body } = await get(`/genre/${id}`);
        assert.equal(status, 404, id);
        assert.ok(body.includes("DEXTREAM"), id);
      }

      assert.deepEqual(seen, []);
      assert.equal((await get("/genre/slice-of-life")).status, 200);
      assert.deepEqual(seen, ["slice-of-life"]);
    }
  );
});

test("halaman daftar: teks di-escape, id di-encode, poster non-http dibuang", async () => {
  const bad = '<script>alert("x")</script>';
  const text = { title: bad, animeId: "a b?c", otakudesuUrl: "javascript:alert(1)" };
  const card = { ...text, poster: "javascript:alert(1)" };
  const genre = { title: bad, genreId: "a b?c" };
  const one = <Card>(anime: Card) => ({ animeList: [anime], pagination: undefined });

  await withSource(
    {
      allAnimes: async () => [{ startWith: bad, animeList: [text] }],
      schedule: async () => [{ title: bad, animeList: [text] }],
      genres: async () => [genre],
      ongoing: async () =>
        one({ ...card, episodes: bad, releaseDay: bad, latestReleaseDate: bad }),
      completed: async () => one({ ...card, episodes: bad, score: bad, lastReleaseDate: bad }),
      byGenre: async () =>
        one({
          ...card,
          studios: bad,
          score: bad,
          episodes: bad,
          season: bad,
          synopsis: { paragraphList: [bad] },
          genreList: [{ title: bad, genreId: "action" }],
        }),
      search: async () => [{ ...card, status: bad, score: bad, genreList: [genre] }],
    },
    async (get) => {
      for (const [path, href] of [
        ["/daftar-anime", "/anime/a%20b%3Fc"],
        ["/jadwal", "/anime/a%20b%3Fc"],
        ["/genre", "/genre/a%20b%3Fc"],
        ["/ongoing", "/anime/a%20b%3Fc"],
        ["/selesai", "/anime/a%20b%3Fc"],
        ["/genre/action", "/anime/a%20b%3Fc"],
        [`/cari?q=${encodeURIComponent(bad)}`, "/anime/a%20b%3Fc"],
      ]) {
        const { status, body } = await get(path!);
        assert.equal(status, 200, path);
        assert.ok(body.includes("&lt;script&gt;"), path);
        assert.ok(!body.includes("<script>"), path);
        assert.ok(!body.includes("javascript:"), path);
        assert.ok(body.includes(`href="${href}"`), `${path}: ${href}`);
      }
    }
  );
});

test("hasil pencarian: label status dan rating dari sumber dibuang", async () => {
  const anime = {
    title: "X",
    animeId: "x",
    poster: "https://example.test/x.jpg",
    genreList: [],
  };

  await withSource(
    {
      search: async () => [
        { ...anime, status: "Status : Ongoing", score: "Rating : 8.10" },
        { ...anime, status: "Status : Completed", score: "Rating : " },
      ],
    },
    async (get) => {
      const { body } = await get("/cari?q=x");
      assert.ok(body.includes("<span>Ongoing</span>"));
      assert.ok(body.includes("★ 8.10"));
      assert.ok(!body.includes("Status :"));
      assert.ok(!body.includes("Rating"));
      assert.equal(body.match(/class="card-badge"/g)?.length, 1, "tanpa skor, tanpa badge");
    }
  );
});

// ---------- detail, nonton, batch ----------

const noEpisode = "Belum ada episode.";
const noVideo = "Video belum tersedia. Pilih server lain atau pakai link download.";
const noDownload = "Belum ada link download.";
const downloadAttrs = 'target="_blank" rel="noopener noreferrer nofollow"';

// Data palsu sebagai dasar untuk test yang mengubah sebagian isinya.
const sample = async () => {
  const source = fakeSource();

  return {
    anime: await source.anime("contoh-ongoing"),
    episode: await source.episode("contoh-ep-1"),
    batch: await source.batch("contoh-batch"),
  };
};

const detailPaths = ["/anime/contoh-ongoing", "/nonton/contoh-ep-1", "/batch/contoh-batch"];

function assertContains(body: string, expected: string[]) {
  for (const s of expected) assert.ok(body.includes(s), s);
}

test("detail menampilkan episode dan batch", async () => {
  const r = await get("/anime/contoh-ongoing", browser);
  assert.equal(r.status, 200);
  const body = await r.text();
  assertContains(body, [
    "<title>Contoh Ongoing | DEXTREAM</title>",
    "<h1>Contoh Ongoing</h1>",
    'src="https://example.test/poster.jpg"',
    "サンプル",
    "<dt>Skor</dt><dd>8.00</dd>",
    "<dt>Tipe</dt><dd>TV</dd>",
    "<dt>Status</dt><dd>Ongoing</dd>",
    "<dt>Episode</dt><dd>12</dd>",
    "<dt>Durasi</dt><dd>24 Menit</dd>",
    "<dt>Tayang</dt><dd>Okt 5, 2026</dd>",
    "<dt>Studio</dt><dd>Contoh Studio</dd>",
    "<dt>Produser</dt><dd>Contoh Producer</dd>",
    'href="/genre/action"',
    "Sinopsis contoh.",
    'href="/nonton/contoh-ep-1"',
    ">Episode 1</a>",
    'href="/batch/contoh-batch"',
    'href="/anime/contoh-selesai"',
  ]);
  assert.equal(body.match(/<h1[ >]/g)?.length, 1);
});

test("nonton menampilkan video, server, download", async () => {
  const r = await get("/nonton/contoh-ep-1", browser);
  assert.equal(r.status, 200);
  const body = await r.text();
  assertContains(body, [
    "<h1>Contoh Ongoing Episode 1</h1>",
    '<iframe title="Pemutar video" allowfullscreen src="https://example.test/player/1"></iframe>',
    "720p",
    'data-server-id="contoh-server"',
    "Contoh Server",
    'href="/nonton/contoh-ep-0"',
    'href="/nonton/contoh-ep-2"',
    'href="/anime/contoh-ongoing"',
    "Mp4 720p",
    "150 MB",
    `href="https://example.test/file.mp4" ${downloadAttrs}`,
    'href="/nonton/contoh-ep-1"',
    'role="status"',
    '<script type="module" src="/assets/watch.js"></script>',
  ]);
  assert.ok(!body.includes(noVideo));
  assert.equal(body.match(/<h1[ >]/g)?.length, 1);
});

test("batch menampilkan info dan download", async () => {
  const r = await get("/batch/contoh-batch", browser);
  assert.equal(r.status, 200);
  const body = await r.text();
  assertContains(body, [
    "<h1>Contoh Ongoing Batch</h1>",
    'src="https://example.test/poster.jpg"',
    "<dt>Tipe</dt><dd>TV</dd>",
    "<dt>Skor</dt><dd>8.00</dd>",
    "<dt>Credit</dt><dd>Contoh Credit</dd>",
    'href="/genre/action"',
    'href="/anime/contoh-ongoing"',
    "<h2>Contoh Ongoing Batch</h2>",
    "720p",
    "1.5 GB",
    `href="https://example.test/file.mp4" ${downloadAttrs}`,
  ]);
  assert.equal(body.match(/<h1[ >]/g)?.length, 1);
});

test("halaman ber-id: id diteruskan ke sumber", async () => {
  const seen: string[] = [];
  const data = await sample();

  await withSource(
    {
      anime: async (id) => (seen.push(id), data.anime),
      episode: async (id) => (seen.push(id), data.episode),
      batch: async (id) => (seen.push(id), data.batch),
    },
    async (get) => {
      for (const path of detailPaths) assert.equal((await get(path)).status, 200, path);
      // halaman nonton juga membaca halaman anime, untuk tanggal upload tiap episode
      assert.deepEqual(seen, ["contoh-ongoing", "contoh-ep-1", "contoh-ongoing", "contoh-batch"]);
    }
  );
});

test("halaman ber-id: id tidak aman tidak sampai ke sumber", async () => {
  const seen: string[] = [];
  const record = async (id: string) => {
    seen.push(id);
    throw new Error("tidak boleh dipanggil");
  };

  await withSource({ anime: record, episode: record, batch: record }, async (get) => {
    for (const route of ["anime", "nonton", "batch"]) {
      for (const id of ["a%3Fb", "a%23b", "a%2Fb", "a%5Cb", "%252e%252E", ".%09."]) {
        const { status, body } = await get(`/${route}/${id}`);
        assert.equal(status, 404, `${route}/${id}`);
        assert.ok(body.includes("DEXTREAM"), `${route}/${id}`);
      }
    }

    assert.deepEqual(seen, []);
  });
});

test("halaman ber-id: sumber gagal menampilkan halaman error", async () => {
  const gone = async () => Promise.reject({ status: 404 });

  await withSource({ anime: gone, episode: gone, batch: gone }, async (get) => {
    for (const path of detailPaths) {
      const { status, body } = await get(path);
      assert.equal(status, 404, path);
      assert.ok(body.includes("Halaman yang kamu cari tidak ditemukan."), path);
    }
  });
});

test("URL javascript: dibuang", async () => {
  const data = await sample();
  const bad = "javascript:alert(1)";
  const badLinks = [{ title: "Host Jahat", url: bad }];
  const mixed = [...badLinks, { title: "Host Baik", url: "https://example.test/baik.mp4" }];
  const qualityList = [
    { title: "360p", size: "99 MB", urlList: badLinks },
    { title: "720p", size: "150 MB", urlList: mixed },
  ];

  await withSource(
    {
      anime: async () => ({
        ...data.anime,
        poster: bad,
        recommendedAnimeList: [{ title: "X", animeId: "x", poster: bad }],
      }),
      episode: async () => ({
        ...data.episode,
        defaultStreamingUrl: bad,
        download: { qualityList },
      }),
      batch: async () => ({
        ...data.batch,
        poster: bad,
        download: { formatList: [{ title: "Batch", qualityList }] },
      }),
    },
    async (get) => {
      for (const path of detailPaths) {
        const { status, body } = await get(path);
        assert.equal(status, 200, path);
        assert.ok(!body.includes("javascript:"), path);
        assert.ok(!body.includes('href=""'), path);
        assert.ok(!body.includes('src=""'), path);
        assert.ok(!body.includes("Host Jahat"), path);

        if (path.startsWith("/anime/")) continue;

        assert.ok(body.includes('href="https://example.test/baik.mp4"'), path);
        assert.ok(body.includes("720p"), path);
        assert.ok(!body.includes("360p</") && !body.includes("99 MB"), `${path}: resolusi tanpa link`);
      }

      assert.ok((await get("/nonton/contoh-ep-1")).body.includes(noVideo));
    }
  );
});

test("data bolong", async () => {
  const data = await sample();

  await withSource(
    {
      anime: async () => ({
        ...data.anime,
        poster: "",
        japanese: "",
        synopsis: { paragraphList: [] },
        batch: null,
        genreList: [],
        episodeList: [],
        recommendedAnimeList: [],
      }),
      episode: async () => ({
        ...data.episode,
        animeId: "",
        defaultStreamingUrl: "",
        hasPrevEpisode: false,
        prevEpisode: null,
        hasNextEpisode: false,
        nextEpisode: null,
        server: { qualityList: [] },
        download: { qualityList: [] },
        info: { ...data.episode.info, episodeList: [] },
      }),
      batch: async () => ({
        ...data.batch,
        poster: "",
        animeId: "",
        genreList: [],
        download: { formatList: [] },
      }),
    },
    async (get) => {
      const expected = {
        "/anime/contoh-ongoing": [
          "Tanpa poster",
          noEpisode,
          "Belum ada sinopsis.",
          "Belum ada anime di sini.",
          "<dt>Skor</dt><dd>8.00</dd>",
        ],
        "/nonton/contoh-ep-1": [
          '<iframe title="Pemutar video" allowfullscreen hidden></iframe>',
          noVideo,
          "Belum ada pilihan server.",
          noDownload,
          noEpisode,
        ],
        "/batch/contoh-batch": ["Tanpa poster", noDownload],
      };

      for (const [path, texts] of Object.entries(expected)) {
        const { status, body } = await get(path);
        assert.equal(status, 200, path);
        assertContains(body, texts);
        assert.ok(!body.includes('href="/batch/'), path);
        assert.ok(!body.includes('src=""'), path);
        assert.ok(!body.includes('href=""'), path);
        assert.ok(!body.includes('href="/anime/"'), path);
        assert.ok(!body.includes('href="/nonton/'), path);
      }
    }
  );
});

test("halaman ber-id: teks di-escape, id di-encode", async () => {
  const data = await sample();
  const bad = '<script>alert("x")</script>';
  const genreList = [{ title: bad, genreId: "a b?c" }];
  const link = { title: bad, url: "https://example.test/f?a=1&b=2" };
  const qualityList = [{ title: bad, size: bad, urlList: [link] }];
  const episodeLink = { title: bad, episodeId: "a b?c" };
  const info = {
    title: bad,
    japanese: bad,
    score: bad,
    producers: bad,
    type: bad,
    episodes: bad,
    duration: bad,
    aired: bad,
    studios: bad,
  };

  await withSource(
    {
      anime: async () => ({
        ...data.anime,
        ...info,
        status: bad,
        synopsis: { paragraphList: [bad] },
        batch: { title: bad, batchId: "a b?c" },
        genreList,
        episodeList: [episodeLink],
        recommendedAnimeList: [{ title: bad, animeId: "a b?c", poster: "" }],
      }),
      episode: async () => ({
        ...data.episode,
        title: bad,
        animeId: "a b?c",
        prevEpisode: episodeLink,
        nextEpisode: episodeLink,
        server: {
          qualityList: [{ title: bad, serverList: [{ title: bad, serverId: '"><b>' }] }],
        },
        download: { qualityList },
        info: { ...data.episode.info, episodeList: [episodeLink] },
      }),
      batch: async () => ({
        ...data.batch,
        ...info,
        credit: bad,
        animeId: "a b?c",
        download: { formatList: [{ title: bad, qualityList }] },
        genreList,
      }),
    },
    async (get) => {
      for (const [path, hrefs] of [
        ["/anime/x", ["/nonton/a%20b%3Fc", "/batch/a%20b%3Fc", "/genre/a%20b%3Fc"]],
        ["/nonton/x", ["/nonton/a%20b%3Fc", "/anime/a%20b%3Fc"]],
        ["/batch/x", ["/anime/a%20b%3Fc", "/genre/a%20b%3Fc"]],
      ] as const) {
        const { status, body } = await get(path);
        assert.equal(status, 200, path);
        assert.ok(body.includes("&lt;script&gt;"), path);
        assert.ok(!body.includes("<script>"), path);
        assert.ok(!body.includes("<b>"), path);

        for (const href of hrefs) assert.ok(body.includes(`href="${href}"`), `${path}: ${href}`);

        // semua <script> adalah file milik kita, tanpa isi inline dan tanpa data dari sumber
        const scripts = body.match(/<script[\s\S]*?<\/script>/g) ?? [];
        for (const script of scripts)
          assert.match(script, /^<script(?: defer| type="module")? src="\/assets\/[\w/-]+\.js"><\/script>$/);
        assert.equal(
          scripts.includes('<script type="module" src="/assets/watch.js"></script>'),
          path === "/nonton/x",
          path
        );
      }

      const { body } = await get("/nonton/x");
      assert.ok(body.includes('data-server-id="&quot;&gt;&lt;b&gt;"'));
      assert.ok(body.includes('href="https://example.test/f?a=1&amp;b=2"'));
    }
  );
});

test("skrip nonton tersaji sebagai JavaScript", async () => {
  for (const path of ["/assets/watch.js", "/assets/switcher.js"]) {
    const r = await get(path);
    assert.equal(r.status, 200, path);
    assert.match(r.headers.get("content-type")!, /javascript/, path);
  }
});

const noscriptNote = "<noscript>";

test("nonton: video bawaan di host yang diblokir tidak dipasang", async () => {
  const data = await sample();

  for (const blocked of [
    "https://desustream.info/dstream/ondesu3/index.php?id=x",
    "https://cdn.pixeldrain.com/u/x",
  ]) {
    await withSource(
      { episode: async () => ({ ...data.episode, defaultStreamingUrl: blocked }) },
      async (get) => {
        const { status, body } = await get("/nonton/contoh-ep-1");

        assert.equal(status, 200);
        assertContains(body, [
          '<iframe title="Pemutar video" allowfullscreen hidden></iframe>',
          noVideo,
          noscriptNote,
          'data-server-id="contoh-server"',
        ]);
        assert.ok(!body.includes(blocked), "URL yang diblokir tidak ikut ditulis");
      }
    );
  }
});

test("nonton: video bawaan yang hanya menyebut nama host terblokir tetap dipasang", async () => {
  const data = await sample();
  const url = "https://example.test/player?from=desustream.com";

  await withSource(
    { episode: async () => ({ ...data.episode, defaultStreamingUrl: url }) },
    async (get) => {
      const { body } = await get("/nonton/contoh-ep-1");

      assert.ok(body.includes(`src="${url}"`));
      assert.ok(!body.includes(noscriptNote));
    }
  );
});

test("nonton: tombol server tanpa judul atau id dibuang, begitu juga barisnya", async () => {
  const data = await sample();
  const qualityList = [
    { title: "", serverList: [] },
    {
      title: "Mirror 144p",
      serverList: [
        { title: "", serverId: "tanpa-judul" },
        { title: "  ", serverId: "judul-spasi" },
        { title: "Tanpa Id", serverId: "" },
      ],
    },
    {
      title: "Mirror 480p",
      serverList: [
        { title: "", serverId: "tanpa-judul" },
        { title: "mega", serverId: "baik" },
      ],
    },
  ];

  await withSource(
    { episode: async () => ({ ...data.episode, server: { qualityList } }) },
    async (get) => {
      const { body } = await get("/nonton/contoh-ep-1");

      assert.equal(body.match(/class="server-row"/g)?.length, 1);
      assert.equal(body.match(/data-server-id=/g)?.length, 1);
      assert.ok(body.includes('data-server-id="baik"'));
      assert.ok(!body.includes("144p"));
    }
  );

  await withSource(
    {
      episode: async () => ({ ...data.episode, server: { qualityList: qualityList.slice(0, 2) } }),
    },
    async (get) => {
      assert.ok((await get("/nonton/contoh-ep-1")).body.includes("Belum ada pilihan server."));
    }
  );
});

test("anime per genre: jumlah episode yang bukan angka tidak jadi badge", async () => {
  const [anime] = (await fakeSource().byGenre("action", 1)).animeList;

  // Isi asli dari sumber saat jumlah episodenya belum diketahui.
  for (const episodes of ["Unknown", "Eps", ""]) {
    await withSource(
      { byGenre: async () => ({ animeList: [{ ...anime!, episodes }], pagination: undefined }) },
      async (get) => {
        const { status, body } = await get("/genre/action");

        assert.equal(status, 200);
        assert.ok(!body.includes(`${episodes} Episode`), episodes);
      }
    );
  }
});

test("beranda punya slider, baris berjalan, dan komunitas", async () => {
  const body = await (await get("/", browser)).text();

  const hero = body.slice(body.indexOf('class="swiper hero-swiper"'), body.indexOf("Sedang Tayang"));
  assert.ok(hero.includes('href="/anime/contoh-ongoing"'), "slider berisi anime on-going");
  assert.ok(hero.includes('src="https://example.test/poster.jpg"'));

  // salinan untuk putaran tanpa jeda tidak dibaca pembaca layar dan tidak bisa difokus
  const copy = body.slice(body.indexOf('class="marquee-copy" aria-hidden="true"'));
  assert.ok(copy.includes('tabindex="-1"'));

  assert.ok(body.includes('id="komunitas"'));
  for (const name of ["Instagram", "TikTok", "Discord", "GitHub"]) assert.ok(body.includes(name), name);
});

test("komunitas: link kosong atau bukan http tidak jadi tautan", () => {
  const out = communitySection([
    { name: "Kosong", icon: "github", description: "a", url: "" },
    { name: "Jahat", icon: "github", description: "b", url: "javascript:alert(1)" },
    { name: "<Isi>", icon: "discord", description: "c", url: "https://example.test/dc" },
  ]).value;

  assert.equal(out.match(/<a /g)?.length, 1);
  assert.ok(out.includes('href="https://example.test/dc" target="_blank" rel="noopener noreferrer"'));
  assert.ok(out.includes("&lt;Isi&gt;"));
  assert.equal(out.match(/Segera hadir/g)?.length, 2);
  assert.ok(!out.includes("javascript:"));
});

test("animasi pembuka hanya dinyalakan lewat script, sekali per kunjungan", async () => {
  const body = await (await get("/genre", browser)).text();

  assert.ok(body.includes('class="splash"'));
  assert.ok(body.includes('<script src="/assets/intro.js"></script>'));
  assert.ok((await (await get("/assets/intro.js")).text()).includes("sessionStorage"));
  // tanpa script, halaman tidak tertutup splash
  assert.ok(!/<html[^>]*class="[^"]*intro/.test(body));
});

test("slider memakai banner, dan poster kalau banner tidak ada", async () => {
  const banner = "https://s4.anilist.co/file/banner/1.jpg";
  const poster = 'class="hero-backdrop" src="https://example.test/poster.jpg"';
  const seen: string[][] = [];

  await withSource(
    {
      banners: async (titles) => {
        seen.push(titles);

        return [banner];
      },
    },
    async (get) => {
      const { body } = await get("/");
      assert.deepEqual(seen, [["Contoh Ongoing"]]);
      assert.ok(body.includes(`class="hero-backdrop is-banner" src="${banner}"`));
      assert.ok(!body.includes(poster));
    }
  );

  // banner hanya hiasan: tidak ada atau gagal, beranda tetap tampil
  for (const banners of [async () => [undefined], async () => Promise.reject(new Error("mati"))]) {
    await withSource({ banners }, async (get) => {
      const { status, body } = await get("/");
      assert.equal(status, 200);
      assert.ok(body.includes(poster));
    });
  }
});

test("banner AniList: sekali minta per daftar judul, hanya gambar AniList yang dipakai", async (t) => {
  const banner = "https://s4.anilist.co/file/banner/2.jpg";
  const media = (bannerImage: string | null) => ({ media: [{ bannerImage }] });
  const requests: any[] = [];

  t.mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    requests.push(JSON.parse(String(init.body)));

    return Response.json({
      data: { a0: media(banner), a1: media("https://jahat.test/x.jpg"), a2: media(null), a3: { media: [] } },
    });
  });

  const titles = ["A \"kutip\"", "B", "C", "D"];
  const expected = [banner, undefined, undefined, undefined];
  assert.deepEqual(await findBanners(titles), expected);
  assert.deepEqual(await findBanners(titles), expected);
  assert.equal(requests.length, 1);
  // judul dikirim sebagai variabel, tidak disisipkan ke teks query
  assert.equal(requests[0].variables.s0, 'A "kutip"');
  assert.ok(!requests[0].query.includes("kutip"));
  assert.deepEqual(await findBanners([]), []);
  assert.equal(requests.length, 1);
});

test("banner AniList: gagal jadi kosong dan tidak diminta terus-menerus", async (t) => {
  let calls = 0;

  t.mock.method(globalThis, "fetch", async () => {
    calls++;

    return new Response("", { status: 429 });
  });

  assert.deepEqual(await findBanners(["gagal"]), [undefined]);
  assert.deepEqual(await findBanners(["gagal"]), [undefined]);
  assert.equal(calls, 1);
});

test("nonton: server beriklan yang tidak bisa dibatasi disembunyikan kalau ada pengganti", async () => {
  const data = await sample();
  const server = (title: string) => ({ title, serverId: `id-${title}` });
  const page = async (titles: string[][], defaultStreamingUrl: string) => {
    let body = "";

    await withSource(
      {
        episode: async () => ({
          ...data.episode,
          defaultStreamingUrl,
          server: {
            qualityList: titles.map((list, i) => ({
              title: `Mirror ${i}`,
              serverList: list.map(server),
            })),
          },
        }),
      },
      async (get) => {
        body = (await get("/nonton/x")).body;
      }
    );

    return body;
  };
  const vidhide = "https://odvidhide.com/embed/x";

  // vidhide membuka tab iklan, dan menolak diputar kalau popup-nya diblokir
  let body = await page([["vidhide"], ["vidhide ", "mega"], ["odstream", "filedon"]], vidhide);
  assert.ok(!body.includes(">vidhide"));
  assert.ok(!body.includes("Mirror 0"), "baris tanpa server ikut hilang");
  assert.ok(body.includes(">mega</button>"));
  assert.ok(body.includes(">filedon</button>"));
  assert.ok(!body.includes(vidhide), "video bawaan vidhide tidak dipasang");

  // satu-satunya yang bisa diputar: tetap ditampilkan
  body = await page([["vidhide", "odstream"]], vidhide);
  assert.ok(body.includes(">vidhide</button>"));
  assert.ok(body.includes(`src="${vidhide}"`));
});

test("nonton: pilihan server dan navigasi episode punya bentuk sendiri", async () => {
  const data = await sample();
  // judul dari sumber diawali spasi
  const qualityList = [{ title: " Mirror 480p", serverList: [{ title: "mega", serverId: "m" }] }];

  await withSource(
    { episode: async () => ({ ...data.episode, server: { qualityList } }) },
    async (get) => {
      const { body } = await get("/nonton/contoh-ep-1");

      assert.ok(body.includes("Pilih server video"));
      // public/watch.js membaca resolusi dari <span> di baris ini
      assert.ok(body.includes('<span>480p</span>'));
      assert.ok(body.includes('class="server-options" role="group" aria-label="480p"'));

      assert.ok(body.includes('class="episode-prev" href="/nonton/contoh-ep-0"'));
      assert.ok(body.includes('class="episode-detail" href="/anime/contoh-ongoing"'));
      assert.ok(body.includes('class="episode-next" href="/nonton/contoh-ep-2"'));
      assert.ok(!body.includes('class="pager"'));
    }
  );
  assert.equal((await get("/assets/vendor/icons/list-ul.svg")).status, 200);
});

test("parser: tanggal upload diambil dari baris episodenya", () => {
  // bentuk daftar di halaman anime; daftar di halaman episode tidak punya tanggal
  const list = parse(`<ul>
    <li><span><a href="https://example.test/episode/x-episode-2/">X Episode 2 Subtitle Indonesia</a></span><span class='zeebr' style='float:right'>7 Oktober,2026</span></li>
    <li><a href="https://example.test/episode/x-episode-1/">Episode 1</a></li>
  </ul>`);
  const [second, first] = otakudesuExtraParser.parseTextEpisodeList(list.querySelectorAll("li a"));

  assert.equal(second?.releaseDate, "7 Oktober 2026");
  assert.equal(second?.title, "2");
  assert.ok(first && !("releaseDate" in first));
});

test("daftar episode menampilkan tanggal upload di halaman detail dan nonton", async () => {
  const data = await sample();
  const [one, two] = [1, 2].map((n) => ({
    title: String(n),
    episodeId: `contoh-ep-${n}`,
    otakudesuUrl: "https://example.test/e",
  }));
  const animeIds: string[] = [];
  const anime = async (id: string) => {
    animeIds.push(id);

    return { ...data.anime, episodeList: [{ ...two!, releaseDate: "14 <Okt> 2026" }, one!] };
  };
  const episode = async () => ({
    ...data.episode,
    animeId: "contoh-ongoing",
    info: { ...data.episode.info, episodeList: [two!, one!] },
  });
  const dated = '>Episode 2 <span class="episode-date">14 &lt;Okt&gt; 2026</span></a>';

  await withSource({ anime, episode }, async (get) => {
    for (const path of ["/anime/contoh-ongoing", "/nonton/contoh-ep-1"]) {
      const { body } = await get(path);
      assert.ok(body.includes(dated), path);
      assert.equal(body.match(/class="episode-date"/g)?.length, 1, "tanpa tanggal, tanpa label");
    }

    assert.deepEqual(animeIds, ["contoh-ongoing", "contoh-ongoing"]);
  });

  // tanggal hanya pelengkap: halaman anime yang gagal tidak menggagalkan halaman nonton
  await withSource({ anime: async () => Promise.reject({ status: 403 }), episode }, async (get) => {
    const { status, body } = await get("/nonton/contoh-ep-1");
    assert.equal(status, 200);
    assert.ok(body.includes(">Episode 2</a>"));
    assert.ok(!body.includes("episode-date"));
  });
});

test("nonton: daftar episode mengikuti halaman anime, yang lebih lengkap", async () => {
  const data = await sample();
  const item = (n: number) => ({
    title: String(n),
    episodeId: `contoh-ep-${n}`,
    otakudesuUrl: "https://example.test/e",
  });
  // halaman episode lama di sumber tidak memuat rilisan terbaru
  const episode = async () => ({
    ...data.episode,
    animeId: "contoh-ongoing",
    prevEpisode: null,
    nextEpisode: null,
    info: { ...data.episode.info, episodeList: [item(1)] },
  });
  const list = async (anime: AnimeSource["anime"]) => {
    let body = "";

    await withSource({ anime, episode }, async (get) => {
      body = (await get("/nonton/contoh-ep-1")).body;
    });

    return [...body.matchAll(/href="\/nonton\/(contoh-ep-\d+)"/g)].map((match) => match[1]);
  };

  assert.deepEqual(
    await list(async () => ({ ...data.anime, episodeList: [item(2), item(1)] })),
    ["contoh-ep-2", "contoh-ep-1"]
  );
  // halaman anime kosong atau gagal: pakai daftar dari halaman episode
  assert.deepEqual(await list(async () => ({ ...data.anime, episodeList: [] })), ["contoh-ep-1"]);
  assert.deepEqual(await list(async () => Promise.reject({ status: 403 })), ["contoh-ep-1"]);
});

test("footer tidak memuat penjelasan unofficial", async () => {
  for (const path of ["/", "/genre", "/nonton/contoh-ep-1", "/tidak-ada"]) {
    const body = await (await get(path, browser)).text();
    assert.ok(body.includes(footerText), path);
    assert.ok(!/unofficial|berafiliasi/i.test(body), path);
  }
});
