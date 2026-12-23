# DEXTREAM: desain ulang tampilan

## Tujuan

Tampilan website punya identitas sendiri dan tidak terlihat seperti salinan situs sumber. Konsepnya mengikuti https://rikkastore.id/ (gelap, gradasi, cahaya lembut, navbar kapsul, slider bertumpuk, animasi interaktif), dengan warna biru dari logo DEXTREAM.

## Lingkup

- Semua halaman web memakai tampilan baru.
- Beranda: slider anime terbaru, grid "Sedang Tayang", baris berjalan "Sudah Tamat", section Komunitas.
- Animasi pembuka sekali per kunjungan, garis progres saat pindah halaman, kerangka berkilau poster, spinner pemutar.
- Komunitas: Instagram, TikTok, Discord, GitHub. Link masih kosong dan diisi owner di satu file.

Bukan lingkup: endpoint JSON, scraper, logika pemilihan server video (termasuk aturan iPhone dan blokir popup), alamat halaman.

## Pendekatan

1. **Tailwind CSS + Alpine.js + Swiper + GSAP di atas render server Express (dipilih).** Deploy tetap sama, logika pemutar tetap terpakai.
2. Next.js sebagai frontend terpisah. Lebih populer, tetapi semua halaman ditulis ulang dan VPS menjalankan dua aplikasi.

## Batasan

- VPS menjalankan hasil build yang di-commit (`npm ci --omit=dev`), jadi semua library disalin ke `public/` saat build; tidak ada CDN untuk JavaScript dan CSS. Font dari Google Fonts.
- Isi tetap terbaca dan bisa diklik tanpa JavaScript.
- `prefers-reduced-motion` mematikan animasi pembuka, reveal, baris berjalan, dan autoplay.
- Layar 360px tidak boleh bisa digeser ke samping.
- Tidak menyalin logo, gambar, atau teks milik rikkastore.id.
