# RPH Studio — Penjana RPH Infografik (Groq)

Aplikasi penjana Rancangan Pengajaran Harian (RPH) infografik digital berkuasa AI
untuk KSSR, KSSM dan Pendidikan Khas.

AI kini guna **Groq** (model lalai `openai/gpt-oss-120b`, sama seperti OPR Digital Pro),
bukan Gemini. Model ganti automatik: `llama-3.3-70b-versatile`.

## Kunci Groq — BARIS 5 & 6 server.ts

Buka `server.ts`:
- **Baris 5:** `const GROQ_API_KEY = "gsk_...";` — TANAM SEMUA KUNCI DI SINI.
  Ada banyak kunci? Tampal semua dalam satu baris, pisah dengan koma:
  `const GROQ_API_KEY = "gsk_aaa,gsk_bbb,gsk_ccc,gsk_ddd";`
  Tiada had bilangan. Dapatkan kunci percuma di https://console.groq.com/keys
  (mula dengan `gsk_`).
- **Baris 6:** `const GROQ_MODEL = "openai/gpt-oss-120b";` — tukar model di sini jika perlu.
- Pilihan: baris 7–15 untuk kunci ke-2 hingga ke-10, satu kunci satu baris,
  kalau tak mahu guna koma di baris 5. Semua kunci bergilir senyap bila satu
  kunci bermasalah (401/403/429/5xx), sama seperti OPR.

Alternatif (tanpa ubah kod): cipta fail `.env.local` dengan
`GROQ_API_KEY=gsk_...` — kunci dalam kod (baris 5) diutamakan jika kedua-duanya ada.

AMARAN: selepas kunci diisi, JANGAN kongsi fail `server.ts` ini secara awam
atau muat naik ke repo GitHub awam.

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies:
   `npm install --legacy-peer-deps`
2. Isi kunci Groq pada baris 5 `server.ts` (lihat atas).
3. Semak status AI (tanpa jana RPH):
   `curl http://localhost:3000/api/ai/status`
   Patut jawab `{"provider":"groq","keysConfigured":1,...}`.
4. Run the app:
   `npm run dev`
   Buka http://localhost:3000
