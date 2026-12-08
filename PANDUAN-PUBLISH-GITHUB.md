# Panduan Publish RPH Studio ke GitHub — Langkah demi Langkah

> Baca dahulu: GitHub hanya simpan kod. App ini perlukan pelayan Node
> (`server.ts`) untuk panggil Groq, jadi **GitHub Pages tidak boleh**
> jalankan app ini. Untuk app live, deploy di Render / Railway / Vercel
> selepas repo siap (lihat Langkah 7).

## Langkah 0 — Semak keselamatan (WAJIB sebelum push)

1. Buka `server.ts`, pastikan **baris 5** masih kosong:
   `const GROQ_API_KEY = "";`
   (Kalau Naim sudah tanam banyak kunci di baris 5, padam SEMUA kunci itu dulu sebelum push.)
2. Kalau sudah isi kunci di baris 5, padam kunci itu dulu — atau isi kunci
   dalam `.env.local` saja (fail itu memang tidak akan naik ke GitHub).
3. Pastikan tiada fail `.env.local` yang mengandungi kunci sebenar akan
   di-push (semak dengan `git status` di Langkah 4).

Sekali kunci ter-push ke repo public, kunci itu dikira bocor — revoke dan
buat kunci baharu di https://console.groq.com/keys.

## Langkah 1 — Buat repo baharu di GitHub

1. Buka https://github.com/new (log masuk akaun GitHub Naim).
2. Repository name: `rph-studio`
3. Description (pilihan): `RPH Studio — Penjana RPH Infografik (Groq)`
4. Pilih **Private** dulu (lebih selamat; boleh tukar Public kemudian).
5. **JANGAN** tick "Add a README file", "Add .gitignore" atau "Choose a license"
   — semua itu sudah ada dalam folder ini.
6. Tekan **Create repository**.
7. GitHub akan tunjuk satu halaman dengan URL repo, contohnya:
   `https://github.com/milokopi01/rph-studio.git`
   Salin URL itu. Gantikan `milokopi01` dengan username GitHub Naim.

## Langkah 2 — Buka folder projek di komputer Naim

Ekstrak zip `RPH-Studio-Groq-v1.1-Kunci-Baris-5.zip`, kemudian buka folder
`rph-studio` itu dalam Terminal / VS Code / Command Prompt.

Cara paling mudah di Windows: buka folder itu, klik kanan di dalam folder
> **Open in Terminal**, atau buka VS Code > **File > Open Folder**.

## Langkah 3 — Pasang Git (sekali saja, jika belum ada)

Semak dahulu:
```
git --version
```
Kalau keluar nombor versi, Git sudah ada — terus ke Langkah 4.
Kalau tidak, pasang dari https://git-scm.com/download/win kemudian
tutup dan buka semula Terminal.

## Langkah 4 — Init, semak, dan commit (dalam folder rph-studio)

Taip satu demi satu (tekan Enter selepas setiap baris):

```
git init
git add .
git status
```

Pada `git status`, semak:
- Yang patut ada: `server.ts`, `README.md`, `package.json`, `src/`, `public/`
- Yang **TAK BOLEH** ada: `.env.local`, `node_modules/`, `dist/`
- Kalau `.env.local` tersenarai, BERHENTI — padam fail itu dari senarai
  dengan `git rm --cached .env.local` dan semak semula.

Kalau semua bersih, commit:

```
git commit -m "RPH Studio Groq v1.1 - kunci baris 5, model baris 6"
git branch -M main
```

## Langkah 5 — Sambung ke repo GitHub dan push

Gantikan URL dengan URL repo Naim dari Langkah 1:

```
git remote add origin https://github.com/milokopi01/rph-studio.git
git push -u origin main
```

GitHub akan minta log masuk:
- Jika guna HTTPS dan diminta kata laluan, **jangan** taip kata laluan
  GitHub — guna **Personal Access Token (PAT)**:
  GitHub > Settings > Developer settings > Personal access tokens >
  Tokens (classic) > Generate new token > tick `repo` > salin token itu
  dan tampal sebagai kata laluan.
- Atau, di VS Code, benarkan sahaja tetingkap pelayar GitHub yang terbuka
  untuk log masuk.

Kalau berjaya, Terminal akan tulis lebih kurang:
`Branch 'main' set up to track remote branch 'main' from 'origin'.`

## Langkah 6 — Semak di GitHub

1. Buka https://github.com/milokopi01/rph-studio
2. Klik fail `server.ts` — pastikan baris 5 masih `""` (kosong).
3. Guna kotak Search di atas repo, cari `gsk_` — patut tiada keputusan.
4. Semak tab **Code** — fail yang ada patut sama seperti dalam folder Naim.

## Langkah 7 — (Pilihan) Deploy supaya app boleh dibuka live

GitHub Pages **tidak boleh** jalankan app ini. Guna Render (percuma):

1. Buka https://render.com > New > Web Service > sambung repo `rph-studio`.
2. Build Command: `npm install --legacy-peer-deps && npm run build`
3. Start Command: `npm start`
4. Environment Variables: tambah `GROQ_API_KEY` = kunci Groq Naim
   (isi di Render, JANGAN dalam kod).
5. Deploy — Render akan beri satu URL live, contohnya
   `https://rph-studio.onrender.com`.

## Kemas kini selepas ini (setiap kali ada perubahan)

Dalam folder projek, taip:

```
git add .
git status
git commit -m "Terangkan perubahan di sini"
git push
```

Sebelum setiap `push`, ulang Langkah 0 — pastikan baris 5 `server.ts`
masih kosong.
