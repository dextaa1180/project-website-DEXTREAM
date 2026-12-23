// Menyiapkan aset browser di public/: compile Tailwind dan salin library dari node_modules.
// Hasilnya di-commit, karena VPS memasang tanpa devDependencies.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL("../", import.meta.url)));

const vendor = "public/vendor";
const libraries = {
  "alpine.js": "alpinejs/dist/cdn.min.js",
  "swiper.js": "swiper/swiper-bundle.min.js",
  "gsap.js": "gsap/dist/gsap.min.js",
  "scrolltrigger.js": "gsap/dist/ScrollTrigger.min.js",
};
const icons = ["arrow-up", "discord", "github", "instagram", "list-ul", "search", "tiktok"];

rmSync(vendor, { recursive: true, force: true });
mkdirSync(`${vendor}/icons`, { recursive: true });

for (const [name, source] of Object.entries(libraries)) {
  copyFileSync(`node_modules/${source}`, `${vendor}/${name}`);
}

for (const icon of icons) {
  copyFileSync(`node_modules/bootstrap-icons/icons/${icon}.svg`, `${vendor}/icons/${icon}.svg`);
}

execFileSync(
  process.execPath,
  [
    "node_modules/@tailwindcss/cli/dist/index.mjs",
    "--input=styles/app.css",
    "--output=public/app.css",
    "--minify",
  ],
  { stdio: "inherit" }
);
