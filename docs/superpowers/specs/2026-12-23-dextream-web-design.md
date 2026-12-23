# DEXTREAM: desain website

Status: disetujui 2026-12-23

## Tujuan

Menjadikan proyek API ini website **DEXTREAM** untuk streaming dan download anime subtitle Indonesia, dengan tampilan bertema `otakudesu.show` dan data dari sumber Otakudesu yang sudah ada.

Alasan (pemahaman kami): pengunjung bisa menonton dan mengunduh di situs dengan nama sendiri.

## Cakupan

**Halaman:** home, daftar anime, jadwal rilis, on-going, selesai, daftar genre, anime per genre, hasil pencarian, detail anime, nonton (pilihan server, episode sebelum dan sesudah, download per resolusi), batch, dan halaman error.

**Tampilan:** gelap, aksen biru, header dengan menu dan kotak cari, grid poster dengan badge episode, tanggal, serta hari atau skor, mengikuti susunan situs acuan. Nyaman di HP. Kode tema ditulis sendiri.

**Brand:** logo dan teks milik DEXTREAM. `docs/brand-guidelines.md` diperbarui.

**Tidak termasuk:** akun, komentar, bookmark, hosting, serta halaman web untuk Kuramanime, Oploverz, dan Samehadaku.

**Jangan sampai:** memakai logo, nama, banner "situs resmi", atau widget Facebook situs acuan; mengubah bentuk response endpoint JSON.

## Kendala

- Video diputar dari pemutar pihak ketiga. Iklan atau popup di dalamnya di luar kendali kita.
- Link download mengarah ke file host pihak ketiga.
- Struktur dan domain sumber bisa berubah sewaktu-waktu.
- Menayangkan anime tanpa lisensi berisiko kena takedown atau masalah hukum kalau dipublikasikan. Sudah disampaikan sebelum desain disetujui.

## Pendekatan

| Pendekatan | Kelebihan | Kekurangan |
|------------|-----------|------------|
| **A. HTML dirender di server Express yang sama (dipilih)** | Satu proses, tanpa dependensi baru, halaman langsung berisi | Interaksi terbatas pada JavaScript kecil |
| B. Aplikasi React terpisah yang memakai API | Interaksi lebih kaya | Build dan deploy kedua, dependensi baru, SEO lebih lemah |
| C. HTML statis yang mengambil API lewat browser | Sederhana | Halaman kosong sebelum JavaScript jalan |

Pilihan A adalah keputusan teknis pembuat, karena tidak ada kebutuhan yang menuntut aplikasi terpisah.

## Keputusan

- Sumber website: Otakudesu saja.
- Semua endpoint JSON tetap berfungsi. `/` menampilkan website untuk browser, dan tetap membalas JSON untuk client API.
- Semua teks dari sumber di-escape sebelum masuk HTML, dan hanya URL `http` atau `https` yang dipakai sebagai link atau video.

## Diserahkan ke pembuat

Susunan file, nama class CSS, cara berbagi data antara halaman web dan API, serta detail tata letak di layar kecil.
