# UX-001 — Review UI/UX Website Publik

| | |
|---|---|
| Tanggal | 2026-11-30 |
| Cakupan | 8 halaman publik (`frontend/src/pages`), header, footer, keranjang. Panel admin **tidak** termasuk. |
| Metode | Heuristik Nielsen + WCAG 2.2 AA ([usability-review], [accessibility-review]); screenshot Chromium 1440×900 & 390×844; walkthrough keyboard otomatis (Playwright); rasio kontras dihitung dari token warna. |
| Branch | `feat/ui-ux-polish` |

Severity: 4 = menghalangi tugas · 3 = besar · 2 = kecil · 1 = kosmetik.

## Temuan yang sudah diperbaiki

| # | Temuan | Bukti | WCAG / heuristik | Sev | Perbaikan (commit) |
|---|---|---|---|---|---|
| 1 | Laci keranjang yang tertutup hanya digeser ke luar layar: tombolnya tetap bisa dicapai dengan Tab (fokus "hilang"), dan bayangannya tampil sebagai garis abu-abu di tepi kanan **setiap** halaman. | Screenshot Karir/Kontak (desktop & HP). | 2.4.3, 2.4.7 | 3 | `inert` + `visibility:hidden` saat tertutup (`fix(cart)`) |
| 2 | Menu HP: tidak ada `aria-expanded`, bukan dialog, Escape tidak menutup, fokus tidak pindah ke laci, tombol menu menghapus outline fokus. Menu desktop tidak berada di `<nav>`. | Kode `Header.jsx` | 4.1.2, 2.1.1, 2.4.3, 2.4.7, 1.3.1 | 3 | `fix(header)` |
| 3 | Tidak ada link "lompat ke konten" dan landmark `<main>`; tidak ada gaya fokus keyboard yang konsisten. | Kode `Layout.jsx`, `index.css` | 2.4.1, 1.3.1, 2.4.7 | 3 | `feat(a11y)` |
| 4 | Judul & kartu bagian disembunyikan lagi (opacity 0 + blur) begitu keluar layar → celah kosong besar saat menggulir balik/mencetak (mis. di atas teks "Tentang" di Beranda). Tidak ada dukungan "kurangi gerakan". | Screenshot Beranda (celah ±300px) | Nielsen #1, 2.3.3 | 2 | Muncul sekali; `prefers-reduced-motion` (`fix(ui)`) |
| 5 | Kontras teks kurang dari 4.5:1: biru aksen `#0284c7` (4.10:1 di putih, 3.84:1 di banner biru muda) dipakai untuk label, link, tombol hover; bar legal footer 3.75:1; teks bantuan form 2.56:1; warna status portofolio hijau 3.77:1 / oranye 3.19:1. | Hitung rasio (lihat `src/test/contrast.test.js`) | 1.4.3 | 3 | Token `sky-600`/`oxygen-600` → `#0275b3` (5.0:1) dan warna lain (`style(a11y)`) |
| 6 | Ajakan utama (Ajukan Penawaran/RFQ) hanya ada di tombol header; Beranda tidak menutup dengan langkah berikutnya. Slot label di atas judul "Tentang" kosong. | Screenshot Beranda | Nielsen #6, #8 | 2 | CTA di hero + pita CTA (penawaran & WhatsApp) sebelum peta (`feat(home)`) |
| 7 | Foto produk di jendela **Spesifikasi** / **Pesan** terpotong: foto hampir persegi (1080×912) dipaksa ke bingkai 480×144 dengan `object-fit: cover`, sehingga tabung hanya terlihat bagian bahunya. Dilaporkan pengguna. | Screenshot jendela Spesifikasi (desktop & HP) | Nielsen #8 | 2 | `contain` di bingkai lebih tinggi berlatar putih (`fix(cart)`, ca738ba) |
| 8 | Foto di **kartu produk** (21 kartu gas & perlengkapan) juga dipotong `object-cover` ke bingkai 160–176px: 40–62% di desktop, sampai 71% di HP (LPG, Dewars, Cylinder, Cradle). Penyebab dasarnya: foto asli punya ruang putih sangat lebar (produk hanya 27–40% tinggi foto), jadi `contain` saja membuat produk tampak kecil. Dilaporkan pengguna. | Pemindaian otomatis rasio potong semua `<img>` + screenshot | Nielsen #8 | 2 | Margin putih foto dipangkas (produk tidak tersentuh) + `object-contain` di bingkai 208px (`fix(products)`) |

Setiap perbaikan punya tes yang gagal sebelum perbaikan (`Cart.test.jsx`, `Header.test.jsx`, `Layout.test.jsx`, `usePageEffects.test.jsx`, `contrast.test.js`, `HomePage.test.jsx`).

## Butuh keputusan tim (belum diubah)

| # | Temuan | Sev | Rekomendasi | Pemilik keputusan |
|---|---|---|---|---|
| A | Link footer **Kebijakan Privasi**, **Ketentuan Layanan**, **Sertifikasi & K3** mengarah ke `#` (link mati). | 2 | Siapkan isi halaman, atau sembunyikan link sampai isinya ada. | Bisnis / legal |
| B | Email berbeda: README menyebut `info@candioxygen.co.id`, situs menampilkan `cdosidoarjo@gmail.com`. | 2 | Pastikan alamat resmi, lalu ubah lewat panel admin. | Bisnis |
| C | Di HP, tombol Telepon/WhatsApp di halaman Kontak baru muncul setelah dua formulir panjang (±1.500px gulir). | 2 | Pindahkan kartu Hotline ke atas formulir pada layar kecil. Perlu dicek dampaknya ke editor visual CMS. | UI/UX + pemilik konten |
| D | Banyak teks 10–11px berhuruf kapital dengan spasi huruf lebar (label, meta kartu). Lolos kontras tapi sulit dibaca. | 1 | Ukuran minimum 12px untuk teks yang perlu dibaca. | UI/UX |
| E | Warna masih ditulis langsung (hex) di banyak komponen, bukan token semantik. | 1 | Bertahap pindahkan ke token (`color.text.accent`, dll.) sesuai [design-system]. | Frontend |
| F | Panel admin memakai biru lama `#0284c7` di `admin.css`. | 1 | Di luar cakupan; samakan bila admin di-review. | Frontend |

## Verifikasi

- `npx vitest run`: 48/48 lulus (sebelumnya 14).
- `npx oxlint`: 0 temuan. `vite build`: sukses.
- Walkthrough keyboard di Chromium: Tab pertama = "Langsung ke konten" (terlihat, y=12px), lalu Enter memindahkan fokus ke `<main>`. Selama 80× Tab, fokus tidak pernah masuk ke laci keranjang yang tertutup. Menu HP: fokus pindah ke tombol Tutup, dan Escape mengembalikan fokus ke tombol menu. Dengan "kurangi gerakan", 0 judul tersembunyi.

[usability-review]: ../../../../skills/ui-ux/usability-review/SKILL.md
[accessibility-review]: ../../../../skills/ui-ux/accessibility-review/SKILL.md
[design-system]: ../../../../skills/ui-ux/design-system/SKILL.md
