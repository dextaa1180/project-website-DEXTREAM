# Brand Guidelines v1.4: DEXTREAM

> Last updated: 2026-12-24
> Status: Draft

Acuan untuk tampilan website DEXTREAM dan semua teks yang dibaca pengguna: halaman website, README, dokumentasi, pesan response API, issue, dan catatan rilis.

## Quick Reference

| Element | Value |
|---------|-------|
| Nama | DEXTREAM (website), `wajik-anime-api` (proyek dan API di baliknya) |
| Kategori | Website unofficial untuk streaming dan download anime subtitle Indonesia |
| Audiens | Penonton anime (website); developer (API) |
| Bahasa | Indonesia, istilah teknis tetap bahasa Inggris |
| Voice | Santai, Jelas, Jujur, Membantu |
| Identitas visual | Tema gelap dengan aksen biru, logo karakter dan wordmark DEXTREAM |

---

## 1. Positioning

### Pernyataan Positioning

Untuk penonton anime berbahasa Indonesia, DEXTREAM adalah website unofficial untuk streaming dan download anime subtitle Indonesia, dengan daftar, jadwal rilis, genre, dan pencarian dalam satu tempat. Data anime di website diambil dari satu sumber, yaitu Otakudesu. Banner di slider beranda diambil dari AniList; kalau tidak ada, poster dipakai sebagai gantinya.

Untuk developer, proyek yang sama tetap menyediakan `wajik-anime-api`, REST API open source yang menyajikan data dari beberapa sumber sebagai JSON.

### Tagline

> Nonton dan download anime subtitle Indonesia.

### Deskripsi

**Pendek** (deskripsi repo, `package.json`):

> Website unofficial untuk streaming dan download anime subtitle Indonesia.

**Panjang** (pembuka README):

> DEXTREAM adalah website untuk streaming dan download anime subtitle Indonesia. Di baliknya ada `wajik-anime-api`, REST API open source yang tetap bisa dipakai developer. Proyek ini unofficial dan tidak berafiliasi dengan sumber mana pun.

### Audiens

| Audiens | Kebutuhan | Yang perlu kita berikan |
|---------|-----------|-------------------------|
| Penonton | Cepat menemukan episode lalu menonton atau mengunduhnya, termasuk dari HP | Pencarian, daftar yang rapi, pilihan server, dan link download per resolusi |
| Developer aplikasi | Endpoint dan response yang bisa diandalkan | Daftar route, parameter, dan arti tiap error |
| Kontributor | Tahu cara memperbaiki parser atau menambah sumber | Struktur folder, lokasi config, dan alur pull request |

---

## 2. Messaging

### Core Attributes

| Attribute | Arti |
|-----------|------|
| **Praktis** | Penonton langsung sampai ke episodenya; developer cukup clone, install, lalu jalankan |
| **Konsisten** | Tampilan sama di semua halaman, response API sama di semua sumber |
| **Terbuka** | Kode open source berlisensi MIT |
| **Transparan** | Status unofficial dan keterbatasan disebutkan dengan jelas |

### Pesan Utama

| Pesan | Bukti di proyek |
|-------|-----------------|
| Nonton dan download di satu situs | Halaman `/nonton/{episodeId}` berisi pemutar, pilihan server, dan link download |
| Mudah dicari | Kotak cari di tiap halaman, `/daftar-anime`, `/jadwal`, `/genre` |
| Satu server, beberapa sumber (API) | Route `/otakudesu`, `/kuramanime`, `/oploverz` |
| Bentuk response seragam (API) | `statusCode`, `statusMessage`, `message`, `data`, `pagination` |
| Bebas dipelajari dan diubah | Lisensi MIT |

Jangan membuat klaim yang belum ada buktinya, misalnya soal kecepatan, uptime, atau jumlah judul. Video dan file download berasal dari pihak ketiga, jadi jangan menjanjikan kualitas atau ketersediaannya.

### Disclaimer

Untuk website, tampil di footer setiap halaman:

> Situs ini unofficial dan tidak berafiliasi dengan sumber yang digunakan. Hak atas konten tetap milik pemiliknya masing-masing. Domain dan struktur situs sumber bisa berubah sewaktu-waktu, sehingga sebagian halaman bisa berhenti berfungsi.

Untuk API, sertakan di README dan halaman dokumentasi:

> API ini unofficial dan tidak berafiliasi dengan sumber yang digunakan. Hak atas konten tetap milik pemiliknya masing-masing. Domain dan struktur situs sumber bisa berubah sewaktu-waktu, sehingga sebagian endpoint bisa berhenti berfungsi.

---

## 3. Voice & Tone

### Brand Personality

| Trait | Description |
|-------|-------------|
| **Santai** | Seperti teman sesama penonton; di dokumentasi API, seperti sesama developer |
| **Jelas** | Kalimat pendek, langsung ke langkah atau jawabannya |
| **Jujur** | Terus terang soal status unofficial, error, dan sumber yang mati |
| **Membantu** | Selalu memberi tahu langkah berikutnya |

### Voice Chart

| Trait | Kita | Bukan |
|-------|------|-------|
| Santai | Akrab dan sopan | Penuh slang sampai membingungkan |
| Jelas | Spesifik, disertai contoh | Panjang dan berputar-putar |
| Jujur | Menyebut apa yang belum bisa | Menjanjikan selalu tersedia |
| Membantu | Menunjukkan cara memperbaiki | Menyalahkan pengguna |

### Tone by Context

| Konteks | Tone | Contoh |
|---------|------|--------|
| Halaman website | Santai dan singkat | "Ketik judul anime di kotak cari." |
| Data kosong di website | Terus terang | "Belum ada link download." |
| Server video gagal | Menunjukkan langkah berikutnya | "Server ini gagal dimuat. Coba server lain." |
| README | Santai dan ringkas | "Jalankan `npm run dev`, lalu buka http://localhost:3001." |
| Dokumentasi endpoint | Netral dan presisi | "Daftar anime sedang tayang. Query `page` bersifat opsional." |
| Pesan sukses | Singkat | "Status: OK 🚀" |
| Error input (400) | Sebut yang salah dan cara benarnya | "Query `page` harus berupa angka." |
| Error tidak ditemukan (404) | Langsung dan membantu | "Anime tidak ditemukan. Periksa kembali id anime." |
| Error server (500) | Tenang, tanpa detail internal | "Terjadi kesalahan tak terduga" |
| Sumber nonaktif | Terus terang | "Sumber ini sedang nonaktif." |
| Balasan issue | Ramah dan konkret | "Makasih laporannya. Boleh kirim URL request dan response-nya?" |

Contoh teks website dan pesan 500 di atas sudah dipakai di kode. Pesan error API lainnya adalah usulan gaya penulisan, bukan teks yang sudah ada di kode.

### Aturan Penulisan

- Sapa pembaca dengan "kamu".
- Tulis nama website `DEXTREAM`, huruf kapital semua.
- Tulis nama proyek dan API `wajik-anime-api`, huruf kecil dengan tanda hubung.
- Tulis "unofficial", "endpoint", "request", "response", dan "scraper" apa adanya.
- Gunakan ejaan baku di dokumentasi: "tidak", bukan "ga"; "instalasi", bukan "installasi".
- Bungkus path, command, dan nama field dengan backtick.
- Emoji hanya untuk pesan status, maksimal satu.

### Forbidden Phrases

- resmi
- official
- legal
- dijamin selalu online
- tercepat
- terlengkap
- tanpa batas

Kata "resmi", "official", dan "legal" boleh dipakai hanya dalam bentuk penyangkalan, misalnya "bukan API resmi".

## 4. Identitas Visual

Tema gelap kebiruan dengan gradasi biru logo, cahaya lembut di latar, dan sudut membulat. Nilai warna di bawah sama dengan variabel di `styles/app.css`.

### Primary Colors

| Nama | Hex | Variabel CSS | Dipakai untuk |
|------|-----|--------------|---------------|
| Aksen | #5CC8EC | `--color-accent` | Link, kata miring di judul seksi, ujung awal gradasi |
| Aksen lembut | #B9ECFA | `--color-accent-soft` | Ujung akhir gradasi tombol dan badge; label resolusi dan teks server terpilih |
| Biru dalam | #2563EB | `--color-deep` | Cahaya latar dan bayangan |

### Neutral Palette

| Nama | Hex | Variabel CSS | Dipakai untuk |
|------|-----|--------------|---------------|
| Latar | #070B14 | `--color-night` | Latar halaman, teks di atas warna aksen |
| Permukaan | #0F1624 | `--color-surface` | Kartu, panel, navbar |
| Permukaan naik | #172033 | `--color-raised` | Menu aktif, lingkaran ikon |
| Teks | #EEF3FB | `--color-ink` | Teks utama |
| Teks redup | #8F9BB3 | `--color-mute` | Menu tidak aktif, keterangan |

Teks di atas warna aksen selalu gelap (`--color-night`).

### Font Stack

```css
--font-heading: 'Plus Jakarta Sans';
--font-body: 'Plus Jakarta Sans';
```

Judul seksi terdiri dari bagian tebal (Plus Jakarta Sans 800) dan lanjutan miring warna aksen (Fraunces italic), contoh: "Sedang Tayang, *episode baru.*". Keduanya dimuat dari Google Fonts.

### Wordmark

- Logo (`public/logo.png`, 44px) di kiri teks `DEXTREAM` tebal (weight 800): "DEX" putih, "TREAM" warna aksen.
- Favicon: logo karakter yang sama (`public/favicon.png`).

### Gerak

- Animasi pembuka sekitar 1,5 detik, sekali per kunjungan.
- Kartu terangkat saat disentuh kursor, bagian halaman muncul saat di-scroll.
- Semua gerak mati kalau perangkat meminta `prefers-reduced-motion`.

### Aturan

- Jangan memakai logo, nama, banner, atau widget media sosial milik situs sumber sebagai identitas DEXTREAM.
- Jangan memakai artwork anime tanpa izin untuk materi promosi.

---

## Changelog

| Version | Date | Changes |
|---------|------|---------|
| 1.0 | 2026-12-23 | Draft awal: positioning, messaging, voice and tone |
| 1.1 | 2026-12-23 | Nama DEXTREAM, website streaming dan download, audiens penonton, warna, tipografi, wordmark, disclaimer website |
| 1.2 | 2026-12-24 | Logo karakter dan favicon baru, font Droid Sans |
| 1.3 | 2026-12-24 | Desain ulang: palet biru logo, Plus Jakarta Sans dan Fraunces, gerak, section Komunitas |
| 1.4 | 2026-12-24 | Sumber data: banner slider dari AniList; nomor versi di judul disamakan |
