# RPH Studio — Penjana RPH Infografik (Groq, GitHub Pages)

Aplikasi penjana Rancangan Pengajaran Harian (RPH) infografik digital berkuasa AI
untuk KSSR, KSSM dan Pendidikan Khas. Kini **mesra GitHub Pages** — tiada pelayan.

AI guna **Groq** terus dari pelayar (model lalai `openai/gpt-oss-120b`, sama
seperti OPR Digital Pro), model ganti automatik `llama-3.3-70b-versatile`.
Groq membenarkan panggilan dari pelayar (CORS `*`), jadi butang Jana dan
ilustrasi AI berfungsi di Pages selagi kunci sudah ditanam.

## Kunci Groq — SATU fail sahaja: src/groqKeys.ts

Buka `src/groqKeys.ts`:
- Tampal **semua** kunci dalam array `GROQ_API_KEYS` — satu kunci satu baris,
  ATAU semua kunci dalam satu baris pisah koma: `"gsk_aaa,gsk_bbb,gsk_ccc"`.
  Tiada had bilangan. Kunci bermasalah (401/403/429/5xx) bergilir senyap ke
  kunci seterusnya, sama seperti OPR.
- Model pada `GROQ_MODEL` dalam fail yang sama.
- Dapatkan kunci percuma di https://console.groq.com/keys (mula dengan `gsk_`).

AMARAN: kunci dalam fail ini akan kelihatan dalam kod JavaScript yang dimuat
turun dari GitHub Pages. Itu harga app tanpa pelayan. Guna kunci khas untuk
app ini sahaja, dan revoke di console.groq.com kalau disalah guna.

## Jalankan di komputer sendiri

```
npm install --legacy-peer-deps
npm run dev        # buka http://localhost:3000
```

`server.ts` masih ada untuk kegunaan Node tempatan, dan ia baca kunci yang
sama dari `src/groqKeys.ts`. GitHub Pages tidak guna fail ini.

## Publish ke GitHub Pages (super-rph)

Punca halaman blank sebelum ini: repo mengandungi kod sumber sahaja, dan
`index.html` asal memuat `/src/main.tsx` (fail TypeScript yang pelayar tidak
boleh jalan) — malah tiada pelayan untuk `/api/*`. Versi ini membaikinya:
kod dibina dahulu (`dist/`), dan Groq dipanggil dari pelayar.

Langkah ringkas (penuh dalam PANDUAN-PUBLISH-PAGES.md):

```
# 1. Isi kunci dalam src/groqKeys.ts
# 2. Bina:
npm install --legacy-peer-deps
npm run build
# 3. Publish isi dist/ ke branch gh-pages (lihat panduan),
#    kemudian di GitHub: Settings > Pages > Branch: gh-pages
```

Semak: buka `https://<username>.github.io/super-rph/` — poster contoh RPH
patut muncul serta-merta (data contoh tersimpan dalam app), kemudian cuba
Jana satu RPH baharu.
