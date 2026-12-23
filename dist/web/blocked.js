// Host pemutar yang menolak ditampilkan di website lain. Daftar yang sama ada di
// public/switcher.js (tsc tidak bisa mengimpornya); test memastikan keduanya cocok.
export const BLOCKED_HOSTS = [
    "desustream.net",
    "desustream.com",
    "desustream.info",
    "desustream.me",
    "pixeldrain.com",
];
export function isBlockedUrl(url) {
    try {
        const host = new URL(url).hostname.replace(/\.$/, "");
        return BLOCKED_HOSTS.some((blocked) => host === blocked || host.endsWith(`.${blocked}`));
    }
    catch {
        return false;
    }
}
