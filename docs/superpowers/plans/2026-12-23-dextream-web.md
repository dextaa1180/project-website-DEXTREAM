# DEXTREAM Web Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Website DEXTREAM untuk streaming dan download anime subtitle Indonesia dari sumber Otakudesu, di server Express yang sudah ada.

**Architecture:** Halaman HTML dirender di server oleh router baru di `src/web/`. Router menerima objek `AnimeSource`, yang di produksi memanggil scraper dan parser Otakudesu yang sudah ada, dan di test diganti data palsu. Satu-satunya JavaScript di browser adalah pengganti server video.

**Tech Stack:** TypeScript, Express 4, `lru-cache` (sudah ada), `node:test` lewat `tsx`, CSS dan JavaScript biasa. Tanpa dependensi baru.

**Spec:** `docs/superpowers/specs/2026-12-23-dextream-web-design.md`

## Global Constraints

- Node.js `20 || >=22`; tidak menambah dependensi.
- Semua endpoint JSON di `/otakudesu`, `/kuramanime`, `/oploverz`, `/samehadaku` tidak berubah. Controller dan parser tidak diubah.
- `/` membalas HTML untuk browser (`Accept: text/html`) dan JSON seperti sekarang untuk `*/*` atau `application/json`.
- Semua teks dari sumber di-escape; hanya URL `http:` / `https:` yang dipakai sebagai `href` atau `src`.
- Teks UI berbahasa Indonesia, menyapa dengan "kamu" (`docs/brand-guidelines.md`).
- Nama tampil: `DEXTREAM`. Tanpa logo, nama, banner "situs resmi", atau widget Facebook situs acuan. Tanpa request ke font atau CDN luar.
- Warna: latar `#000000`, header `#2a2a2a`, menu `#222222`, panel `#333333`, aksen `#00ADFF`, tombol `#1D41FD`, teks `#FFFFFF`.
- Tidak commit kecuali user memintanya.

## Review Focus

1. Judul atau sinopsis berisi HTML/skrip, atau link `javascript:`: tampil sebagai teks, link dibuang (Task 1).
2. Pencarian dengan `&`, `#`, spasi, kosong, atau `q` dua kali: kata kunci utuh atau ajakan mencari, tanpa crash (Task 3).
3. Data bolong (tanpa poster, episode, batch, atau URL video): halaman tetap tampil dengan keterangan (Task 4).
4. Sumber mati atau pindah domain: halaman error DEXTREAM, bukan JSON atau stack trace (Task 2).
5. Klik beberapa server berturut-turut, atau server gagal: klik terakhir yang menang, ada pesan gagal (Task 4).

---

### Task 1: Helper HTML aman

**Files:**
- Create: `src/web/html.ts`, `tests/web/html.test.ts`
- Modify: `package.json` (script `test`)

**Interfaces:**
- Produces:
  - `class Html { constructor(readonly value: string) }`
  - `html(strings: TemplateStringsArray, ...values: unknown[]): Html`: nilai `Html` disisipkan apa adanya, array digabung per elemen, `null`/`undefined`/`false` jadi kosong, lainnya di-escape (`& < > " '`).
  - `safeUrl(url: unknown): string`: URL asli kalau protokolnya `http:` atau `https:`, selain itu `""`.

- [ ] **Step 1: Tambah script** `"test": "node -r tsconfig-paths/register --import tsx --test tests/web/*.test.ts"`
- [ ] **Step 2: Tulis test**

```ts
test("escape teks sumber", () => {
  assert.equal(html`<p>${'<script>"x"&\'</script>'}</p>`.value,
    "<p>&lt;script&gt;&quot;x&quot;&amp;&#39;&lt;/script&gt;</p>");
});
test("Html dan array tidak di-escape ulang, nilai kosong hilang", () => {
  assert.equal(html`${[html`<i>${"a<"}</i>`, html`<b></b>`]}${null}${undefined}${false}${0}`.value,
    "<i>a&lt;</i><b></b>0");
});
test("safeUrl hanya http/https", () => {
  assert.equal(safeUrl("https://a.test/x?y=1"), "https://a.test/x?y=1");
  for (const bad of ["javascript:alert(1)", " JavaScript:alert(1)", "data:text/html,x", "/relatif", "", undefined])
    assert.equal(safeUrl(bad), "");
});
```

- [ ] **Step 3:** `npm test`. Diharapkan: gagal, modul `src/web/html.ts` belum ada.
- [ ] **Step 4:** Tulis `src/web/html.ts`; `safeUrl` memakai `new URL()` di dalam `try`.
- [ ] **Step 5:** `npm test`. Diharapkan: semua lulus.

### Task 2: Kerangka web, home, dan error

**Files:**
- Create: `src/app.ts`, `src/web/source.ts`, `src/web/router.ts`, `src/web/layout.ts`, `src/web/components.ts`, `src/web/views/home.ts`, `public/style.css`, `public/favicon.svg`, `tests/web/fake-source.ts`, `tests/web/router.test.ts`
- Modify: `src/index.ts` (hanya `createApp().listen(...)`)

**Interfaces:**
- Consumes: `html`, `Html`, `safeUrl` (Task 1); tipe di `@interfaces/otakudesu.interface.js` (`import type * as T`); `IPagination` global.
- Produces:
  - `interface AnimeSource` di `source.ts`, semua `Promise`:
    `home(): T.IHome`, `schedule(): T.IScheduleCollection[]`, `allAnimes(): T.IAnimeCollection[]`, `genres(): T.ITextGenreCard[]`, `ongoing(page: number)` dan `completed(page: number)` serta `byGenre(genreId: string, page: number)`: `{ animeList, pagination: IPagination | undefined }` (tipe kartu masing-masing), `search(q: string): T.ISearchedAnimeCard[]`, `anime(id: string): T.IAnimeDetails`, `episode(id: string): T.IEpisodeDetails`, `batch(id: string): T.IBatchDetails`.
  - `otakudesuSource: AnimeSource`: path dan argumen scraper sama persis dengan `src/controllers/otakudesu.controller.ts` (termasuk `ref` home `https://google.com/` dan `sanitize` untuk daftar anime). `search` memakai `encodeURIComponent(q)`. Hasil di-cache `LRUCache` 10 menit, maksimum 100; kegagalan tidak di-cache.
  - `createApp(source: AnimeSource = otakudesuSource): Express`
  - `createWebRouter(source: AnimeSource): Router`
  - `layout(o: { title: string; active?: string; query?: string; body: Html }): string`: dokumen lengkap, judul `"<title> | DEXTREAM"`, `<meta name="viewport">`, wordmark `DEX`+`TREAM`, menu Home `/`, Daftar Anime `/daftar-anime`, Jadwal `/jadwal`, On-Going `/ongoing`, Selesai `/selesai`, Genre `/genre`, form `GET /cari` dengan input `q` (maxlength 50), footer berisi disclaimer dari brand guidelines.
  - `animeCard(o: { href: string; title: string; poster?: string; topLeft?: string; date?: string; badge?: string }): Html`, `cardGrid(cards: Html[]): Html` (kosong: "Belum ada anime di sini."), `section(title: string, body: Html, moreHref?: string): Html`, `pager(base: string, p: IPagination | undefined): Html`.
  - `fakeSource(overrides?: Partial<AnimeSource>): AnimeSource` dengan satu data contoh per method; dipakai Task 3 dan 4.

- [ ] **Step 1: Tulis test** (`createApp(fakeSource()).listen(0)`, lalu `fetch`)

```ts
test("/ untuk browser membalas HTML home", async () => {
  const r = await get("/", { headers: { Accept: "text/html,*/*;q=0.8" } });
  assert.match(r.headers.get("content-type")!, /text\/html/);
  assert.match(r.headers.get("vary")!, /Accept/);
  const body = await r.text();
  for (const s of ["<title>Home | DEXTREAM</title>", "On-Going Anime", 'href="/anime/contoh-ongoing"', 'href="/anime/contoh-selesai"'])
    assert.ok(body.includes(s), s);
});
test("/ untuk client API tetap JSON", async () => {
  const j = await (await get("/")).json();
  assert.deepEqual(j.data.routes.map((x: any) => x.path), ["/otakudesu", "/kuramanime", "/oploverz"]);
});
test("sumber gagal menampilkan halaman error", async () => {
  // source.home melempar { status: 404 }, { status: 403 }, dan new Error("rahasia internal")
  // status respons berturut-turut 404, 502, 500; semuanya text/html berisi "DEXTREAM"
  // isi 500 memuat "Terjadi kesalahan tak terduga" dan tidak memuat "rahasia internal"
});
test("alamat tak dikenal: 404 HTML untuk browser", ...); // GET /tidak-ada
test("aset tersaji", ...); // GET /assets/style.css dan /assets/favicon.svg: 200
```

Teks halaman error: 404 "Halaman yang kamu cari tidak ditemukan. Periksa kembali alamatnya.", 502 "Sumber sedang tidak bisa diakses. Coba lagi nanti."

- [ ] **Step 2:** `npm test`. Diharapkan: gagal, `src/app.ts` belum ada.
- [ ] **Step 3:** Implementasi. `createApp` memindahkan isi `index.ts` sekarang; `/` memakai `req.accepts(["json", "html"]) === "html"` dan `res.vary("Accept")`; aset lewat `express.static(fileURLToPath(new URL("../public/", import.meta.url)))` di `/assets` (berlaku untuk `src/` maupun `dist/`). Router web punya error handler sendiri.
- [ ] **Step 4:** Tulis `style.css`: warna dari Global Constraints, font `"Noto Sans", "Droid Sans", system-ui, sans-serif`, garis aksen 4px di bawah menu dan judul seksi; grid poster rasio 2:3 dengan 5 kolom, 3 kolom di bawah 900px, 2 kolom di bawah 560px; badge kiri atas (episode, tanggal), kanan (hari atau skor), judul overlay bawah.
- [ ] **Step 5:** `npm test` dan `npx tsc --noEmit`. Diharapkan: lulus tanpa error.

### Task 3: Halaman daftar

**Files:**
- Create: `src/web/views/lists.ts`
- Modify: `src/web/router.ts`, `tests/web/router.test.ts`, `public/style.css`

**Interfaces:**
- Consumes: semua dari Task 2.
- Produces: route `/daftar-anime` (dikelompokkan per `startWith`), `/jadwal` (per hari), `/ongoing?page=`, `/selesai?page=`, `/genre`, `/genre/:genreId?page=`, `/cari?q=`. Di `router.ts`: `pageNumber(v: unknown): number` (cocok `/^[1-9]\d{0,5}$/`, selain itu 1) dan `isSafeId(id: string): boolean` (tidak kosong, bukan `.`/`..`, tanpa `/ \ ? #`; kalau tidak aman: 404). Task 4 memakai `isSafeId`.

- [ ] **Step 1: Tulis test**

```ts
test("setiap halaman daftar tampil", ...); // 200, judul seksi, dan link /anime/<id> atau /genre/<id> dari data palsu
test("page tidak valid jadi 1", ...);      // ?page=2 → source menerima 2; ?page=abc, -1, 0 → 1
test("pager memakai nextPage", ...);        // href="/ongoing?page=2"
test("kata kunci sampai utuh", ...);        // ?q=a%26b%23+c → source.search menerima "a&b# c"
test("q kosong, spasi, atau ganda", ...);   // "", "%20%20": 200 + "Ketik judul anime di kotak cari.", search tidak dipanggil; ?q=a&q=b: 200, search("a")
test("q lebih dari 50 karakter dipotong", ...);
test("hasil kosong", ...);                  // "Tidak ada anime yang cocok."
test("id tidak aman", ...);                 // /genre/a%3Fb → 404, byGenre tidak dipanggil
```

- [ ] **Step 2:** `npm test`. Diharapkan: test baru gagal dengan 404.
- [ ] **Step 3:** Implementasi view dan route. `q` di-`trim`, ditampilkan kembali di kotak cari.
- [ ] **Step 4:** `npm test` dan `npx tsc --noEmit`. Diharapkan: lulus.

### Task 4: Detail, nonton, dan batch

**Files:**
- Create: `src/web/views/details.ts`, `src/web/views/watch.ts`, `public/switcher.js`, `public/watch.js`, `tests/web/switcher.test.ts`
- Modify: `src/web/router.ts`, `tests/web/router.test.ts`, `public/style.css`

**Interfaces:**
- Consumes: Task 1 sampai 3; endpoint `POST /otakudesu/server/:serverId` → `{ data: { details: { url } } }`.
- Produces: route `/anime/:animeId`, `/nonton/:episodeId`, `/batch/:batchId`; `createSwitcher(load: (id: string) => Promise<string>, apply: (url: string) => void, fail: () => void): (id: string) => Promise<void>` di `switcher.js` (diekspor sebagai ES module).

Isi halaman:
- Detail: poster, judul, judul Jepang, info (skor, tipe, status, episode, durasi, tayang, studio, produser), genre, sinopsis, daftar episode ke `/nonton/<id>`, link batch ke `/batch/<id>` kalau ada, rekomendasi.
- Nonton: `iframe` dari `defaultStreamingUrl` (`allowfullscreen`), tombol server per resolusi dengan `data-server-id`, episode sebelum/sesudah, link ke detail anime, download per resolusi (judul, ukuran, link `target="_blank" rel="noopener noreferrer nofollow"`), daftar episode.
- Batch: info ringkas dan download per format dan resolusi.

- [ ] **Step 1: Tulis test**

```ts
test("detail menampilkan episode dan batch", ...);   // href="/nonton/contoh-ep-1", href="/batch/contoh-batch"
test("nonton menampilkan video, server, download", ...); // <iframe src="https://..., data-server-id, ukuran file
test("URL javascript: dibuang", ...);                 // defaultStreamingUrl dan urlList berisi javascript:alert(1) → body tidak memuat "javascript:"
test("data bolong", ...);                             // poster "", episodeList [], batch null, streaming "" →
  // 200; "Belum ada episode.", "Video belum tersedia. Pilih server lain atau pakai link download."; tanpa 'href="/batch/' dan 'src=""'
test("klik terakhir menang", ...);                    // load("a") selesai setelah load("b"): apply hanya dipanggil dengan URL b
test("server gagal atau URL bukan http", ...);        // load reject, atau hasil "javascript:x": fail() dipanggil, apply tidak
```

- [ ] **Step 2:** `npm test`. Diharapkan: test baru gagal.
- [ ] **Step 3:** Implementasi. `watch.js` (`<script type="module">`) memasang klik tombol: `fetch` dengan method `POST` ke `/otakudesu/server/${encodeURIComponent(id)}`, `apply` mengisi `iframe.src` dan menandai tombol aktif, `fail` menampilkan "Server ini gagal dimuat. Coba server lain."
- [ ] **Step 4:** `npm test` dan `npx tsc --noEmit`. Diharapkan: lulus.

### Task 5: Brand, README, dan verifikasi nyata

**Files:**
- Modify: `docs/brand-guidelines.md`, `README.md`

- [ ] **Step 1:** Brand guidelines v1.1: nama DEXTREAM, deskripsi sebagai website streaming dan download, audiens penonton (developer tetap untuk API), warna dan tipografi dari Global Constraints dengan heading `### Primary Colors`, `### Secondary Colors`, `### Neutral Palette`, wordmark. Periksa dengan `inject-brand-context.cjs`: warna dan voice terbaca.
- [ ] **Step 2:** README: perkenalan DEXTREAM, daftar halaman, `npm test`, bagian API yang sudah ada tetap.
- [ ] **Step 3:** `npm test`, `npm run build`, `npm start`. Diharapkan: lulus, server jalan dari `dist/`.
- [ ] **Step 4:** Dengan data asli, buka di browser pada lebar 1280px dan 375px: setiap route di atas. Diharapkan: 200, poster tampil, tidak ada scroll horizontal, video termuat, ganti server bekerja, `GET /otakudesu/home` masih JSON. Matikan server sesudahnya.
