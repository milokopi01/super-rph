# Panduan Publish RPH Studio v2.0 ke GitHub Pages — Langkah demi Langkah

## Kenapa halaman Naim blank sebelum ini?

Dua punca, sudah saya sahkan live di https://milokopi01.github.io/super-rph/:

1. Repo mengandungi **kod sumber sahaja**. `index.html` yang di-Pages memuat
   `<script src="/src/main.tsx">` — fail TypeScript mentah yang pelayar
   tidak boleh jalankan. Hasilnya `<div id="root">` kekal kosong: halaman
   putih sahaja.
2. App asal perlukan **pelayan Node** (`server.ts`) untuk `/api/rph/generate`.
   GitHub Pages hanya hos fail statik — tiada pelayan, jadi Jana AI memang
   tidak boleh jalan dalam bentuk lama itu.

Versi v2.0 membaiki kedua-duanya: Groq kini dipanggil **terus dari pelayar**
(`src/utils/groqClient.ts`, kunci dalam `src/groqKeys.ts`), dan hasil binaan
(`dist/`) menggunakan laluan relatif (`./assets/...`) supaya jalan di
mana-mana subpath Pages seperti `/super-rph/`.

## Langkah 0 — Isi kunci (WAJIB sebelum bina)

1. Buka `src/groqKeys.ts`.
2. Tampal semua kunci Groq Naim dalam array `GROQ_API_KEYS` — satu kunci
   satu baris, atau semua dalam satu baris pisah koma.
3. Model sudah betul: `openai/gpt-oss-120b` (baris `GROQ_MODEL`).

Kunci akan terbenam dalam fail JavaScript yang dimuat turun dari Pages —
sesiapa boleh membacanya. Guna kunci khas untuk app ini sahaja.

## Langkah 1 — Bina dist

Dalam folder projek:

```
npm install --legacy-peer-deps
npm run build
```

Semak folder `dist/` terhasil dan mengandungi `index.html` + folder `assets/`.
Buka `dist/index.html` dalam teks — dia patut rujuk `./assets/index-....js`,
BUKAN `/src/main.tsx`.

## Langkah 2 — Publish dist ke branch gh-pages

Cara ini kekalkan kod sumber di branch `main`, dan Pages dihidangkan dari
branch `gh-pages` yang hanya mengandungi hasil binaan. Taip dalam folder
projek (gantikan `milokopi01` dan `super-rph` jika berbeza):

```
git checkout main
git add .
git commit -m "RPH Studio v2.0 Pages - Groq dari pelayar"
git push origin main
```

Kemudian bina dan hantar dist ke branch baharu:

```
npm run build
git checkout --orphan gh-pages
git rm -rf .
cp -r dist/* .
git add .
git commit -m "Pages v2.0"
git push origin gh-pages --force
git checkout main
```

Perhatian: `git rm -rf .` di atas hanya berlaku dalam branch `gh-pages`
yang baharu itu — kod sumber Naim kekal selamat di branch `main`.

## Langkah 3 — Tetapkan Pages ke gh-pages

1. Buka repo di GitHub > **Settings** > **Pages**.
2. Build and deployment > Branch: pilih **`gh-pages`** dan folder **/(root)**.
3. Tekan **Save**. Tunggu 1–2 minit.
4. Buka `https://milokopi01.github.io/super-rph/` — poster contoh RPH patut
   muncul. Buat hard refresh (Ctrl+Shift+R) kalau masih nampak halaman lama.

## Langkah 4 — Semak Jana AI

1. Dalam app, isi Mata Pelajaran + Standard Pembelajaran (atau pilih satu
   pratetap DSKP), tekan **Jana RPH Infografik**.
2. Kalau keluar ralat kunci tidak sah — semak semula kunci dalam
   `src/groqKeys.ts`, bina semula (`npm run build`) dan ulang Langkah 2.
3. Kalau keluar ralat had (429) — tunggu seminit, kunci seterusnya akan
   diambil automatik.

## Cara mudah (alternatif, tanpa branch)

Kalau Naim tidak mahu urus branch: salin **isi** folder `dist/` (fail
`index.html` + folder `assets/`) ke dalam repo `super-rph` dan gantikan
fail lama, kemudian push ke `main`. Kelemahannya: repo itu tidak lagi
mengandungi kod sumber — simpan zip kod sumber ini sebagai sandaran.

## Kemas kini selepas ini

Setiap kali tukar kunci atau kod:

```
# di branch main: commit kod seperti biasa, kemudian
npm run build
git checkout gh-pages
git rm -rf .
cp -r dist/* .
git add .
git commit -m "Kemas kini Pages"
git push origin gh-pages --force
git checkout main
```
