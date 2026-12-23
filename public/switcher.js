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

function hostMatches(url, hosts) {
  try {
    const host = new URL(url).hostname.replace(/\.$/, "");

    return hosts.some((entry) => host === entry || host.endsWith(`.${entry}`));
  } catch {
    return false;
  }
}

export function isBlockedUrl(url) {
  return hostMatches(url, BLOCKED_HOSTS);
}

// Host yang membuka popup iklan saat diputar, dan sudah dites tetap memutar tanpa izin popup.
const POPUP_AD_HOSTS = ["filedon.co", "abyssplayer.com"];
// Tanpa allow-popups dan allow-top-navigation: iframe tidak bisa membuka tab atau memindahkan halaman.
const SANDBOX = "allow-scripts allow-same-origin allow-presentation";

export function hasPopupAds(url) {
  return hostMatches(url, POPUP_AD_HOSTS);
}

function isHttpUrl(url) {
  try {
    const { protocol } = new URL(url);

    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Pemutar Mega di iPhone tidak memutar di halaman, tetapi membuka tab baru ke mega.nz.
 * iPad tidak ikut: perilakunya di sana belum diuji.
 */
export function opensMegaInTab(userAgent) {
  return /iPhone|iPod/.test(userAgent);
}

// Judul tombol hanya menentukan urutan coba; boleh tidaknya dipakai ditentukan hostname-nya.
function titleRank(title, megaLast) {
  if (megaLast) {
    if (/mega/i.test(title)) return 4;
    // sudah dicoba di iPhone: memutar di halaman
    if (/filedon/i.test(title)) return 1;
  }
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
 * @param {{ megaLast?: boolean }} [options]
 * @returns {Mirror[]} salinan yang sudah diurutkan
 */
export function orderMirrors(mirrors, { megaLast = false } = {}) {
  return [...mirrors].sort(
    (a, b) =>
      titleRank(a.title, megaLast) - titleRank(b.title, megaLast) ||
      resolutionDistance(a.resolution) - resolutionDistance(b.resolution)
  );
}

// Daftar coba otomatis. Kalau Mega ditaruh paling akhir, satu Mega tetap disisakan
// sebagai cadangan supaya jatah percobaan tidak habis oleh server yang diblokir.
function candidates(mirrors, megaLast) {
  const ordered = orderMirrors(mirrors, { megaLast });
  const first = ordered.slice(0, MAX_ATTEMPTS);
  const mega = ordered.find((mirror) => /mega/i.test(mirror.title));

  if (megaLast && mega && !first.includes(mega)) first[first.length - 1] = mega;

  return first;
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

  // sandbox hanya berlaku kalau dipasang sebelum iframe memuat
  if (hasPopupAds(url)) next.setAttribute("sandbox", SANDBOX);
  else next.removeAttribute("sandbox");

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
 * @param {boolean} [o.megaLast] coba Mega paling akhir (iPhone)
 */
export function createSwitcher({ load, apply, fail, exhausted, megaLast = false }) {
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

      for (const mirror of candidates(mirrors, megaLast)) {
        const { url } = await resolve(mirror);

        if (request !== latest) return;
        if (url) return apply(url, mirror);
      }

      exhausted();
    },
  };
}
