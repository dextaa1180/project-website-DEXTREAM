# Rencana: desain ulang DEXTREAM

Spec: `docs/superpowers/specs/2026-12-24-dextream-redesign-design.md`. Dikerjakan langsung (tanpa subagent), tanpa commit: owner yang commit.

## Struktur

| Berkas | Isi |
|---|---|
| `styles/app.css` | Sumber Tailwind: token warna dan semua komponen |
| `scripts/build-assets.mjs` | Compile Tailwind ke `public/app.css`, salin library ke `public/vendor/` |
| `public/app.js` | Slider, reveal, progres halaman, kerangka poster |
| `public/watch.js` | Tambah spinner pemutar |
| `src/web/layout.ts` | Font, splash, navbar kapsul, footer |
| `src/web/community.ts` | Daftar media sosial dan section Komunitas |
| `src/web/views/home.ts` | Slider, grid, baris berjalan, komunitas |

## Tugas

1. Test dulu di `tests/web/router.test.ts`: slider, komunitas (kosong dan terisi), splash, aset baru tersaji.
2. Pasang devDependencies, tulis `build-assets.mjs`, `styles/app.css`.
3. Ubah layout, komponen, beranda; tambah `community.ts` dan `app.js`.
4. Spinner pemutar di `watch.js`.
5. `npm test`, `npx tsc --noEmit`, `npm run build`; cek di browser lebar desktop dan HP, tanpa JavaScript, dan dengan reduced motion.
6. Perbarui `docs/brand-guidelines.md` dan `README.md`.
