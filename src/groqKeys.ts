// ============================================================
//  KUNCI GROQ — TANAM DI SINI SAHAJA (satu fail ini sahaja)
//  Fail ini dibaca oleh app di GitHub Pages DAN oleh server.ts.
// ============================================================
// CARA 1 (paling senang): tampal SEMUA kunci dalam satu baris,
// pisah dengan koma. Tiada had bilangan.
//   export const GROQ_API_KEYS: string[] = ["gsk_aaa,gsk_bbb,gsk_ccc"];
//
// CARA 2: satu kunci satu baris dalam array di bawah.
//
// Dapatkan kunci percuma di https://console.groq.com/keys
// (setiap kunci mula dengan gsk_).
//
// AMARAN: kunci dalam fail ini akan kelihatan dalam kod JavaScript
// yang dimuat turun dari GitHub Pages — sesiapa boleh membacanya.
// Itu harga untuk app Pages tanpa pelayan. Guna kunci khas untuk
// app ini sahaja, dan revoke kunci itu di console.groq.com kalau
// ia disalah guna. JANGAN guna kunci yang sama untuk projek lain.
export const GROQ_API_KEYS: string[] = [
  "",
  "",
  "",
  "",
  "",
];

// MODEL GROQ — tukar di sini jika perlu (sama seperti OPR).
export const GROQ_MODEL = "openai/gpt-oss-120b";

// Model ganti automatik bila model utama sibuk.
export const GROQ_MODEL_FALLBACK = "llama-3.3-70b-versatile";
