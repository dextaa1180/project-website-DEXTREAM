import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { BLOCKED_HOSTS as SERVER_BLOCKED_HOSTS, isBlockedUrl as isBlockedOnServer } from "../../src/web/blocked.js";
// @ts-ignore skrip browser biasa, tanpa deklarasi tipe
import * as player from "../../public/switcher.js";

interface Mirror {
  id: string;
  title: string;
  resolution: string;
}

const {
  BLOCKED_HOSTS,
  createSwitcher,
  isBlockedUrl,
  loadServerUrl,
  orderMirrors,
  replaceFrame,
} = player;

const mirror = (id: string, title = "lain", resolution = " Mirror 480p"): Mirror => ({
  id,
  title,
  resolution,
});

// load yang hasilnya ditentukan belakangan, untuk mengatur urutan selesai.
function setup() {
  const pending = new Map<
    string,
    { resolve: (url: unknown) => void; reject: (err: Error) => void }
  >();
  const loaded: string[] = [];
  const applied: string[] = [];
  const playing: Mirror[] = [];
  const reasons: string[] = [];
  let exhausted = 0;
  const switcher = createSwitcher({
    load: (id: string) =>
      new Promise((resolve, reject) => {
        loaded.push(id);
        pending.set(id, { resolve, reject });
      }),
    apply: (url: string, chosen: Mirror) => {
      applied.push(url);
      playing.push(chosen);
    },
    fail: (reason: string) => reasons.push(reason),
    exhausted: () => exhausted++,
  });
  const choose = (id: string): Promise<void> => switcher.choose(mirror(id));
  const auto = (mirrors: Mirror[]): Promise<void> => switcher.auto(mirrors);
  const flush = () => new Promise((resolve) => setImmediate(resolve));
  // Selesaikan permintaan `id`, lalu biarkan rangkaian otomatis maju.
  const answer = async (id: string, url: unknown) => {
    const request = pending.get(id)!;

    if (url instanceof Error) request.reject(url);
    else request.resolve(url);

    await flush();
  };

  return {
    choose,
    auto,
    answer,
    flush,
    pending,
    loaded,
    applied,
    playing,
    reasons,
    failures: () => reasons.length,
    exhausted: () => exhausted,
  };
}

test("klik terakhir menang", async () => {
  const s = setup();
  const a = s.choose("a");
  const b = s.choose("b");

  s.pending.get("b")!.resolve("https://example.test/b");
  s.pending.get("a")!.resolve("https://example.test/a");
  await Promise.all([a, b]);

  assert.deepEqual(s.applied, ["https://example.test/b"]);
  assert.equal(s.failures(), 0);
});

test("hasil klik lama yang selesai duluan juga diabaikan", async () => {
  const s = setup();
  const a = s.choose("a");
  const b = s.choose("b");

  s.pending.get("a")!.resolve("https://example.test/a");
  await a;
  assert.deepEqual(s.applied, []);

  s.pending.get("b")!.resolve("http://example.test/b");
  await b;
  assert.deepEqual(s.applied, ["http://example.test/b"]);
});

test("kegagalan klik lama tidak menimpa klik terakhir", async () => {
  const s = setup();
  const a = s.choose("a");
  const b = s.choose("b");

  s.pending.get("b")!.resolve("https://example.test/b");
  await b;
  s.pending.get("a")!.reject(new Error("lambat lalu gagal"));
  await a;

  assert.deepEqual(s.applied, ["https://example.test/b"]);
  assert.equal(s.failures(), 0);
});

test("server gagal", async () => {
  const s = setup();
  const a = s.choose("a");

  s.pending.get("a")!.reject(new Error("HTTP 500"));
  await a;

  assert.deepEqual(s.reasons, ["error"]);
  assert.deepEqual(s.applied, []);
});

test("URL bukan http dianggap gagal", async () => {
  const bad = ["javascript:x", "data:text/html,x", "No iframe found", "/relatif", "", undefined];
  const s = setup();

  for (const [i, url] of bad.entries()) {
    const done = s.choose("a");

    s.pending.get("a")!.resolve(url);
    await done;
    assert.equal(s.failures(), i + 1, String(url));
  }

  assert.deepEqual(s.applied, []);
});

test("klik server yang diblokir: video tetap, alasannya 'blocked'", async () => {
  const s = setup();
  const a = s.choose("a");

  await s.answer("a", "https://desustream.info/dstream/x");
  await a;

  assert.deepEqual(s.applied, []);
  assert.deepEqual(s.reasons, ["blocked"]);
});

const hostCases: [string, boolean][] = [
  ["https://desustream.net/x", true],
  ["https://desustream.com/x", true],
  ["https://desustream.info/x", true],
  ["https://desustream.me/x", true],
  ["https://pixeldrain.com/u/x", true],
  ["http://cdn.a.desustream.info/x", true],
  ["https://DesuStream.COM/x", true],
  ["https://desustream.com./x", true],
  ["https://desustream.com:8443/x", true],
  ["https://notdesustream.com/x", false],
  ["https://desustream.com.example.test/x", false],
  ["https://example.test/?url=https://desustream.com/", false],
  ["https://example.test/desustream.com", false],
  ["https://desustream.com@example.test/", false],
  ["https://desustream.org/x", false],
  ["https://mega.nz/embed/x", false],
  ["bukan url", false],
  ["", false],
];

test("host diblokir dicocokkan lewat akhiran hostname, sama di browser dan server", () => {
  assert.deepEqual(BLOCKED_HOSTS, SERVER_BLOCKED_HOSTS);

  for (const [url, blocked] of hostCases) {
    assert.equal(isBlockedUrl(url), blocked, `browser: ${url}`);
    assert.equal(isBlockedOnServer(url), blocked, `server: ${url}`);
  }
});

test("urutan otomatis: blogs, mega, lainnya, lalu host beriklan popup", () => {
  const order = orderMirrors([
    mirror("abyss", "abyss"),
    mirror("filedon", "filedon"),
    mirror("vidhide", "vidhide"),
    mirror("mega", "mega"),
    mirror("blogs", "Blogs "),
  ]).map((m: Mirror) => m.id);

  assert.deepEqual(order, ["blogs", "mega", "vidhide", "abyss", "filedon"]);
});

test("urutan otomatis: di dalam satu kelompok, 480p dulu lalu yang terdekat", () => {
  const input = [
    mirror("?", "a", ""),
    mirror("1080", "a", " Mirror 1080p"),
    mirror("720", "a", " Mirror 720p"),
    mirror("360", "a", " Mirror 360p"),
    mirror("480", "a", " Mirror 480p"),
    mirror("mega720", "mega", " Mirror 720p"),
  ];
  const copy = [...input];

  assert.deepEqual(
    orderMirrors(input).map((m: Mirror) => m.id),
    ["mega720", "480", "360", "720", "1080", "?"]
  );
  assert.deepEqual(input, copy, "daftar asli tidak diubah");
});

test("otomatis: satu per satu, yang gagal atau diblokir lanjut ke berikutnya", async () => {
  const s = setup();
  const done = s.auto([mirror("a"), mirror("b"), mirror("c"), mirror("d"), mirror("e")]);

  assert.deepEqual(s.loaded, ["a"], "belum boleh meminta server berikutnya");
  await s.answer("a", new Error("timeout"));
  assert.deepEqual(s.loaded, ["a", "b"]);
  await s.answer("b", "https://pixeldrain.com/u/x");
  await s.answer("c", "No iframe found");
  await s.answer("d", "https://example.test/d");
  await done;

  assert.deepEqual(s.loaded, ["a", "b", "c", "d"]);
  assert.deepEqual(s.applied, ["https://example.test/d"]);
  assert.equal(s.playing[0]?.id, "d", "server yang diputar ikut dilaporkan");
  assert.equal(s.failures(), 0);
  assert.equal(s.exhausted(), 0);
});

test("otomatis: meminta server sesuai urutan prioritas", async () => {
  const s = setup();
  const done = s.auto([mirror("x", "filedon"), mirror("y", "mega")]);

  await s.answer("y", "https://example.test/y");
  await done;

  assert.deepEqual(s.loaded, ["y"]);
});

test("otomatis: paling banyak 4 percobaan, lalu menyerah", async () => {
  const s = setup();
  const done = s.auto(["a", "b", "c", "d", "e", "f"].map((id) => mirror(id)));

  for (const id of ["a", "b", "c", "d"]) await s.answer(id, "https://desustream.net/x");
  await done;

  assert.deepEqual(s.loaded, ["a", "b", "c", "d"]);
  assert.deepEqual(s.applied, []);
  assert.equal(s.exhausted(), 1);
  assert.equal(s.failures(), 0);
});

test("otomatis: tanpa server atau semua gagal, menyerah", async () => {
  const empty = setup();

  await empty.auto([]);
  assert.equal(empty.exhausted(), 1);

  const s = setup();
  const done = s.auto([mirror("a")]);

  await s.answer("a", new Error("HTTP 500"));
  await done;
  assert.equal(s.exhausted(), 1);
});

test("klik membatalkan urutan otomatis: hasilnya diabaikan dan tidak berlanjut", async () => {
  for (const autoResult of ["https://example.test/a", "https://desustream.net/x"]) {
    const s = setup();
    const automatic = s.auto([mirror("a"), mirror("b")]);
    const clicked = s.choose("z");

    await s.answer("z", "https://example.test/z");
    await s.answer("a", autoResult);
    await Promise.all([automatic, clicked]);

    assert.deepEqual(s.loaded, ["a", "z"], autoResult);
    assert.deepEqual(s.applied, ["https://example.test/z"], autoResult);
    assert.equal(s.exhausted(), 0, autoResult);
  }
});

test("klik yang gagal tetap membatalkan urutan otomatis dan pesan menyerahnya", async () => {
  const s = setup();
  const automatic = s.auto([mirror("a")]);
  const clicked = s.choose("z");

  await s.answer("a", new Error("HTTP 500"));
  await s.answer("z", "https://desustream.net/x");
  await Promise.all([automatic, clicked]);

  assert.deepEqual(s.loaded, ["a", "z"]);
  assert.equal(s.exhausted(), 0);
  assert.deepEqual(s.reasons, ["blocked"]);
});

test("permintaan server: POST dengan batas waktu 10 detik", async (t: TestContext) => {
  const signal = new AbortController().signal;
  const timeout = t.mock.method(AbortSignal, "timeout", () => signal);
  const calls: [string, RequestInit][] = [];
  const request = async (url: string, init: RequestInit) => {
    calls.push([url, init]);

    return Response.json({ data: { details: { url: "https://example.test/v" } } });
  };

  assert.equal(await loadServerUrl("a/b?c", request), "https://example.test/v");
  assert.equal(calls[0]![0], "/otakudesu/server/a%2Fb%3Fc");
  assert.equal(calls[0]![1].method, "POST");
  assert.equal(calls[0]![1].signal, signal);
  assert.deepEqual(timeout.mock.calls[0]!.arguments, [10000]);

  await assert.rejects(
    loadServerUrl("a", async () => new Response("", { status: 500 })),
    /HTTP 500/
  );
});

test("ganti video dengan iframe baru supaya riwayat browser tidak bertambah", () => {
  const steps: string[] = [];
  const next = {
    hidden: true,
    setAttribute() {},
    removeAttribute() {},
    set src(url: string) {
      steps.push(`src ${url}`);
    },
  };
  const old = {
    cloneNode(deep: boolean) {
      steps.push(`clone ${deep}`);

      return next;
    },
    replaceWith(node: unknown) {
      assert.equal(node, next);
      steps.push("replace");
    },
    set src(url: string) {
      assert.fail(`src iframe lama tidak boleh diubah: ${url}`);
    },
  };

  assert.equal(replaceFrame(old, "https://example.test/v"), next);
  // src harus terpasang sebelum iframe masuk dokumen, supaya muatan pertamanya tidak dicatat
  assert.deepEqual(steps, ["clone false", "src https://example.test/v", "replace"]);
  assert.equal(next.hidden, false);
});

// Pemutar Mega di iPhone membuka tab baru, tidak memutar di halaman.
test("iPhone dikenali dari user agent; desktop, Android, dan iPad tidak", () => {
  const ua = {
    iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) CriOS/140.0 Mobile/15E148",
    ipod: "Mozilla/5.0 (iPod touch; CPU iPhone OS 15_0 like Mac OS X)",
    ipad: "Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)",
    android: "Mozilla/5.0 (Linux; Android 15) Chrome/140.0 Mobile",
    windows: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0",
  };

  assert.deepEqual(
    Object.entries(ua).filter(([, value]) => player.opensMegaInTab(value)).map(([name]) => name),
    ["iphone", "ipod"],
  );
});

test("urutan iPhone: filedon didahulukan, Mega paling akhir", () => {
  const order = orderMirrors(
    [
      mirror("mega", "mega"),
      mirror("abyss", "abyss"),
      mirror("vidhide", "vidhide"),
      mirror("filedon", "filedon"),
      mirror("blogs", "blogs"),
    ],
    { megaLast: true },
  ).map((m: Mirror) => m.id);

  assert.deepEqual(order, ["blogs", "filedon", "vidhide", "abyss", "mega"]);
});

test("iPhone: Mega tetap dicoba sebagai cadangan walau yang diblokir banyak", async () => {
  const asked: string[] = [];
  const applied: string[] = [];
  const switcher = createSwitcher({
    megaLast: true,
    load: async (id: string) => {
      asked.push(id);

      return id === "mega" ? "https://mega.nz/embed/x" : "https://desustream.net/x";
    },
    apply: (url: string) => applied.push(url),
    fail: () => {},
    exhausted: () => assert.fail("tidak boleh menyerah"),
  });

  await switcher.auto([
    mirror("a", "odstream"),
    mirror("b", "otakuwatch7"),
    mirror("c", "odstreamhd"),
    mirror("d", "otakuwatch7hd"),
    mirror("mega", "mega"),
  ]);

  assert.deepEqual(asked, ["a", "b", "c", "mega"]);
  assert.deepEqual(applied, ["https://mega.nz/embed/x"]);
});

test("popup diblokir hanya untuk host yang beriklan, dipasang sebelum src", () => {
  const sandboxOf = (url: string) => {
    let sandbox: string | undefined = "sisa";
    let atSrc: string | undefined;
    const next = {
      hidden: true,
      setAttribute: (_: string, value: string) => (sandbox = value),
      removeAttribute: () => (sandbox = undefined),
      set src(_: string) {
        atSrc = sandbox;
      },
    };

    replaceFrame({ cloneNode: () => next, replaceWith: () => {} }, url);

    return atSrc;
  };
  const sandbox = "allow-scripts allow-same-origin allow-presentation";

  assert.equal(sandboxOf("https://filedon.co/embed/x"), sandbox);
  assert.equal(sandboxOf("https://player.abyssplayer.com/?v=x"), sandbox);
  // Mega harus tetap boleh membuka tab baru di iPhone
  assert.equal(sandboxOf("https://mega.nz/embed/x"), undefined);
  // host yang belum dites tidak dibatasi
  assert.equal(sandboxOf("https://evilfiledon.co/x"), undefined);
  assert.equal(sandboxOf("https://example.test/v"), undefined);
});
