import {
  createSwitcher,
  hasPopupAds,
  loadServerUrl,
  opensMegaInTab,
  replaceFrame,
} from "./switcher.js";

const megaOpensTab = opensMegaInTab(navigator.userAgent);

const player = document.querySelector(".player");
const status = document.querySelector(".server-status");
const mirrors = Array.from(document.querySelectorAll("button[data-server-id]"), (button) => ({
  id: button.dataset.serverId,
  title: button.textContent,
  resolution: button.closest(".server-row").querySelector("span").textContent,
  button,
}));
let frame = player.querySelector("iframe");

const switcher = createSwitcher({
  megaLast: megaOpensTab,
  load: (id) => loadServerUrl(id),
  apply(url, chosen) {
    frame = replaceFrame(frame, url);
    player.querySelector(".empty")?.remove();
    status.textContent =
      megaOpensTab && /mega/i.test(chosen.title)
        ? "Di iPhone, video Mega terbuka di tab baru. Coba server lain kalau ada, atau pakai link download."
        : "";

    for (const { button } of mirrors) {
      button.setAttribute("aria-pressed", String(button === chosen.button));
    }
  },
  fail(reason) {
    status.textContent =
      reason === "blocked"
        ? "Server ini tidak bisa diputar di sini. Coba server lain."
        : "Server ini gagal dimuat. Coba server lain.";
  },
  exhausted() {
    status.textContent =
      "Video tidak bisa diputar otomatis. Pakai link download di bawah, atau coba server lain kalau ada.";
  },
});

for (const mirror of mirrors) {
  mirror.button.addEventListener("click", () => {
    status.textContent = "Memuat server...";
    switcher.choose(mirror);
  });
}

// Video bawaan dari host beriklan dipasang ulang supaya popup-nya ikut diblokir.
const preset = frame.getAttribute("src");
if (preset && hasPopupAds(preset)) frame = replaceFrame(frame, preset);

// Tanpa video bawaan yang bisa dipasang, cari sendiri server yang bisa diputar.
if (!frame.getAttribute("src")) {
  status.textContent = "Mencari server yang bisa diputar...";
  switcher.auto(mirrors);
}
