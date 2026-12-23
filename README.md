# DEXTREAM

Nonton dan download anime subtitle Indonesia.

DEXTREAM adalah website untuk streaming dan download anime subtitle Indonesia. Di baliknya ada `wajik-anime-api`, REST API open source yang tetap bisa kamu pakai. Proyek ini unofficial dan tidak berafiliasi dengan sumber mana pun.

## Halaman website

Website mengambil data dari Otakudesu saja. Jalankan server, lalu buka http://localhost:3001 di browser.

| Halaman                | Isi                                                  |
| ---------------------- | ---------------------------------------------------- |
| `/`                    | Home: anime on-going dan anime selesai               |
| `/daftar-anime`        | Semua anime, dikelompokkan menurut huruf awal        |
| `/jadwal`              | Jadwal rilis per hari                                |
| `/ongoing`             | Anime on-going, per halaman                          |
| `/selesai`             | Anime selesai, per halaman                           |
| `/genre`               | Daftar genre                                         |
| `/genre/{genreId}`     | Anime dalam satu genre, per halaman                  |
| `/cari?q={kata kunci}` | Hasil pencarian                                      |
| `/anime/{animeId}`     | Detail anime, sinopsis, dan daftar episode           |
| `/nonton/{episodeId}`  | Pemutar video, pilihan server, dan link download     |
| `/batch/{batchId}`     | Link download batch                                  |

Video diputar lewat pemutar pihak ketiga, jadi iklan atau popup di dalamnya di luar kendali kami. Link download juga mengarah ke file host pihak ketiga.

Host `desustream` menolak ditampilkan di website ini. Saat dicek pada 2026-12-23, video bawaan di 9 episode yang dicek semuanya ada di host itu. Karena itu website tidak memasang video dari `desustream` atau `pixeldrain`:

- Kalau video bawaan ada di host tersebut atau kosong, website mencoba server lain secara otomatis, paling banyak 4 kali. Urutannya `blogs`, `mega`, server lain, lalu `filedon` dan `abyss` yang iklannya membuka popup, dengan resolusi 480p didahulukan. Pencarian otomatis ini butuh JavaScript.
- Kamu tetap bisa memilih server sendiri di bawah pemutar. Kalau server yang dipilih tidak bisa diputar di sini, video yang sedang tampil tidak diganti.
- Kalau tidak ada server yang bisa diputar, pakai link download.

Server yang terpilih otomatis belum tentu videonya masih ada. Kalau pemutarnya menampilkan pesan bahwa video sudah dihapus, pilih server lain.

## Sumber API

| Sumber     | Endpoint      | Situs                      |
| ---------- | ------------- | -------------------------- |
| Otakudesu  | `/otakudesu`  | https://otakudesu.show     |
| Kuramanime | `/kuramanime` | https://v9.kuramanime.blog |
| Oploverz   | `/oploverz`   | https://oploverz.am        |

Endpoint `/samehadaku` sedang nonaktif.

Domain sumber sering berubah. Kalau sebuah sumber berhenti berfungsi, cek dulu domainnya, lalu perbarui URL di `src/configs/{sumber}.config.ts`.

## Instalasi

Kamu butuh Node.js 20, atau 22 ke atas.

```sh
# clone repo
git clone https://github.com/wajik45/wajik-anime-api.git

# masuk ke folder repo
cd wajik-anime-api

# install dependensi
npm install

# jalankan server mode development
npm run dev
```

Server berjalan di http://localhost:3001.

## Test

```sh
npm test
```

Test memakai data palsu, jadi tidak menghubungi situs sumber.

## Build

```sh
# build
npm run build

# jalankan server hasil build
npm start
```

## Tampilan dan komunitas

Gaya ditulis di `styles/app.css` (Tailwind CSS). `npm run build` mengubahnya menjadi `public/app.css` dan menyalin Alpine.js, Swiper, GSAP, serta ikon ke `public/vendor/`. Jangan mengedit hasil build langsung; setelah mengubah gaya saja, cukup `npm run build:assets`.

Banner di slider beranda diambil dari API publik [AniList](https://anilist.co) berdasarkan judul. Kalau tidak ada banner, poster dipakai sebagai gantinya.

Link media sosial di section Komunitas ada di `src/web/community.ts`. Isi `url`, lalu jalankan `npm run build`.

## Deploy

Website butuh folder `public/` di samping `dist/`. `Dockerfile` dan `vercel.json` sudah menyertakannya.

`vercel.json` menunjuk ke `dist/index.js`, jadi jalankan `npm run build` sebelum deploy ke Vercel.

Kalau kamu deploy lewat Git, `dist/` hasil build juga harus kamu commit, termasuk file barunya: jalankan `git add dist` sebelum commit. `git commit -a` saja tidak cukup, karena file baru seperti `dist/app.js` dan isi `dist/web/` tidak ikut.

## Route API

| Endpoint    | Isi response                        |
| ----------- | ----------------------------------- |
| `/`         | Daftar sumber                       |
| `/{sumber}` | Daftar route milik sumber tersebut  |

Di `/`, browser mendapat halaman home DEXTREAM. Client API, misalnya `fetch` atau `curl` tanpa header `Accept` khusus, tetap mendapat JSON.

Buka `/{sumber}` untuk melihat path, deskripsi, dan parameter tiap route. Kalau membukanya lewat browser, pakai ekstensi JSON formatter supaya lebih mudah dibaca.

## Contoh request

```js
(async () => {
  const response = await fetch("http://localhost:3001/otakudesu/ongoing?page=1");
  const result = await response.json();

  console.log(result);
})();
```

## Contoh response

Isi `animeList` di bawah ini dipotong menjadi satu item.

```json
{
  "statusCode": 200,
  "statusMessage": "OK",
  "message": "",
  "data": {
    "animeList": [
      {
        "title": "Dr. Stone Season 3 Part 2",
        "poster": "https://otakudesu.show/wp-content/uploads/2024/01/Dr.-Stone-Season-3-Part-2-Sub-Indo.jpg",
        "episodes": "11",
        "animeId": "drstn-s3-p2-sub-indo",
        "latestReleaseDate": "05 Jan",
        "releaseDay": "Jum'at",
        "otakudesuUrl": "https://otakudesu.show/anime/drstn-s3-p2-sub-indo/"
      }
    ]
  },
  "pagination": {
    "currentPage": 1,
    "prevPage": null,
    "hasPrevPage": false,
    "nextPage": 2,
    "hasNextPage": true,
    "totalPages": 4
  }
}
```

## Bentuk response

Semua response JSON dari API memakai field yang sama.

| Field           | Isi                                                  |
| --------------- | ---------------------------------------------------- |
| `statusCode`    | Kode status HTTP                                     |
| `statusMessage` | Nama status HTTP, misalnya `OK`                      |
| `message`       | Keterangan tambahan, kosong kalau tidak ada          |
| `data`          | Data yang diminta, `null` kalau tidak ada            |
| `pagination`    | Info halaman, `null` kalau endpoint tidak berhalaman |

Kalau request gagal, penyebabnya bisa kamu lihat dari `statusCode` dan `message`:

- `400`: parameter request tidak valid. Periksa parameter di daftar route.
- `404`: data tidak ditemukan. Periksa id atau slug yang kamu kirim. Status ini juga bisa muncul kalau situs sumber pindah domain.
- `500`: terjadi kesalahan di server, dengan pesan `Terjadi kesalahan tak terduga`. Cek apakah situs sumber masih bisa diakses dan domainnya masih sama.

## Kontribusi

Laporan bug dan pull request diterima lewat GitHub. Saat melaporkan bug, sertakan URL request dan response yang kamu terima.

| Folder         | Isi                              |
| -------------- | -------------------------------- |
| `src/configs`  | URL sumber dan pengaturan server |
| `src/routes`   | Daftar endpoint                  |
| `src/scrapers` | Pengambilan data dari sumber     |
| `src/parsers`  | Pengolahan HTML menjadi data     |
| `src/web`      | Halaman website                  |
| `public`       | Aset browser, sebagian hasil build |
| `styles`       | Sumber Tailwind CSS              |
| `scripts`      | Build aset                       |
| `tests`        | Test website                     |

Panduan gaya penulisan ada di [docs/brand-guidelines.md](docs/brand-guidelines.md).

## Disclaimer

API ini unofficial dan tidak berafiliasi dengan sumber yang digunakan. Hak atas konten tetap milik pemiliknya masing-masing. Domain dan struktur situs sumber bisa berubah sewaktu-waktu, sehingga sebagian endpoint bisa berhenti berfungsi.

## Lisensi

[MIT](LICENSE)
