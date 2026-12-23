// Logika pemilihan server video. Tanpa DOM global, supaya bisa dites di Node.

// Host pemutar yang menolak ditampilkan di website lain.
// Daftar yang sama ada di src/web/blocked.ts.
export const BLOCKED_HOSTS = [
  "desustream.net",
  "desustream.com",
  "desustream.info",
  "desustream.me",
  "pixeldrain.com",
];

const MAX_ATTEMPTS = 4;
// Data sumber tidak menyebut resolusi video bawaan; biasanya 480p.
const PREFERRED_RESOLUTION = 480;

export function isBlockedUrl(url) {
  try {
    const host = new URL(url).hostname.replace(/\.$/, "");

    return BLOCKED_HOSTS.some((blocked) => host === blocked || host.endsWith(`.${blocked}`));
  } catch {
    return false;
  }
}

function isHttpUrl(url) {
  try {
    const { protocol } = new URL(url);

    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

// Judul tombol hanya menentukan urutan coba; boleh tidaknya dipakai ditentukan hostname-nya.
function titleRank(title) {
  if (/blog/i.test(title)) return 0;
  if (/mega/i.test(title)) return 1;
  // host yang iklannya membuka popup
  if (/filedon|abyss/i.test(title)) return 3;

  return 2;
}

function resolutionDistance(label) {
  const match = /(\d{3,4})p/i.exec(label);

  return match ? Math.abs(Number(match[1]) - PREFERRED_RESOLUTION) : Number.MAX_SAFE_INTEGER;
}

/**
 * @template {{ title: string, resolution: string }} Mirror
 * @param {Mirror[]} mirrors
 * @returns {Mirror[]} salinan yang sudah diurutkan
 */
export function orderMirrors(mirrors) {
  return [...mirrors].sort(
    (a, b) =>
      titleRank(a.title) - titleRank(b.title) ||
      resolutionDistance(a.resolution) - resolutionDistance(b.resolution)
  );
}

/** Ambil URL video milik server `id` dari API. */
export async function loadServerUrl(id, request = fetch) {
  const response = await request(`/otakudesu/server/${encodeURIComponent(id)}`, {
    method: "POST",
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const { data } = await response.json();

  return data.details.url;
}

/**
 * Pasang video lewat iframe baru. Mengganti `src` iframe yang sudah ada menambah
 * riwayat browser, sehingga tombol Back hanya memundurkan video.
 */
export function replaceFrame(frame, url) {
  const next = frame.cloneNode(false);

  next.src = url;
  next.hidden = false;
  frame.replaceWith(next);

  return next;
}

/**
 * Pengganti server video. Kalau beberapa server diklik berturut-turut,
 * hanya hasil klik terakhir yang dipakai, dan klik menghentikan pencarian otomatis.
 *
 * @param {object} o
 * @param {(id: string) => Promise<string>} o.load ambil URL video milik server `id`
 * @param {(url: string, mirror: object) => void} o.apply pasang URL video
 * @param {(reason: "blocked" | "error") => void} o.fail server yang diklik tidak bisa dipakai
 * @param {() => void} o.exhausted pencarian otomatis tidak menemukan server yang bisa dipakai
 */
export function createSwitcher({ load, apply, fail, exhausted }) {
  let latest = 0;

  async function resolve(mirror) {
    try {
      const url = await load(mirror.id);

      if (!isHttpUrl(url)) return { reason: "error" };

      return isBlockedUrl(url) ? { reason: "blocked" } : { url };
    } catch {
      return { reason: "error" };
    }
  }

  return {
    async choose(mirror) {
      const request = ++latest;
      const { url, reason } = await resolve(mirror);

      if (request !== latest) return;

      if (url) apply(url, mirror);
      else fail(reason);
    },

    async auto(mirrors) {
      const request = ++latest;

      for (const mirror of orderMirrors(mirrors).slice(0, MAX_ATTEMPTS)) {
        const { url } = await resolve(mirror);

        if (request !== latest) return;
        if (url) return apply(url, mirror);
      }

      exhausted();
    },
  };
}
