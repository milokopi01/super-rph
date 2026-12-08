// Penjana RPH + ilustrasi melalui Groq TERUS DARI PELAYAR.
// Dibina untuk GitHub Pages: tiada pelayan, tiada /api/*.
// Kunci dibaca dari src/groqKeys.ts (satu fail sahaja).
// Logik di sini sama tepat seperti server.ts dahulu — prompt DSKP,
// normalisasi minit, kunci builtinKey/iconKey dan dokumen RPH.
import { GROQ_API_KEYS, GROQ_MODEL, GROQ_MODEL_FALLBACK } from '../groqKeys';
import type { RphDocument, RphGenerationInput } from '../types/rph';

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

export function getGroqKeys(): string[] {
  const keys: string[] = [];
  for (const entry of GROQ_API_KEYS) {
    for (const part of String(entry || '').split(',')) {
      const k = part.trim();
      if (k && !keys.includes(k)) keys.push(k);
    }
  }
  return keys;
}

export function getGroqStatus() {
  const keys = getGroqKeys();
  return {
    provider: 'groq',
    model: GROQ_MODEL,
    fallbackModel: GROQ_MODEL_FALLBACK,
    keysConfigured: keys.length,
    ok: keys.length > 0,
  };
}

function requireGroqKeys(): string[] {
  const keys = getGroqKeys();
  if (keys.length === 0) {
    throw new Error(
      'Kunci Groq belum diisi. Isi kunci dalam src/groqKeys.ts (dapatkan di https://console.groq.com/keys).'
    );
  }
  return keys;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function extractUpstreamError(err: any): { code: number; statusText: string; rawMsg: string } {
  let code = Number(err?.status || err?.code || 0);
  let statusText = String(err?.statusText || '');
  let rawMsg = String(err?.message || '');

  if (rawMsg.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(rawMsg);
      const inner = parsed?.error ?? parsed;
      if (inner) {
        if (!code && inner.code) code = Number(inner.code) || 0;
        if (inner.status) statusText = String(inner.status);
        if (inner.message) rawMsg = String(inner.message);
      }
    } catch {
      // keep rawMsg
    }
  }
  return { code, statusText, rawMsg };
}

function isTransientAiError(err: any): boolean {
  const { code, statusText, rawMsg } = extractUpstreamError(err);
  if (code === 503 || code === 429 || code === 500 || code === 502 || code === 504) {
    return true;
  }
  return /UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|timeout|overloaded|ECONNRESET|ETIMEDOUT|fetch failed/i.test(
    `${statusText} ${rawMsg}`
  );
}

export function formatGroqError(err: any, fallbackMessage: string): string {
  const { code, statusText, rawMsg } = extractUpstreamError(err);
  const combined = `${statusText} ${rawMsg}`;

  if (code === 503 || /UNAVAILABLE|high demand|overloaded/i.test(combined)) {
    return 'Pelayan model Groq sedang mengalami trafik sangat tinggi buat sementara waktu (503). Kami telah mencuba semula secara automatik; sila tunggu 10–20 saat dan klik jana semula.';
  }
  if (code === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(combined)) {
    return 'Had permintaan sementara Groq telah dicapai (429). Sila tunggu kira-kira 30–60 saat sebelum mencuba semula.';
  }
  if (code === 403 || code === 401 || /PERMISSION_DENIED|API_KEY_INVALID|Invalid API Key/i.test(combined)) {
    return 'Kunci API Groq tidak sah atau tiada kebenaran. Sila semak kunci dalam src/groqKeys.ts (dapatkan kunci baharu di https://console.groq.com/keys).';
  }
  return rawMsg || fallbackMessage;
}

async function groqChatOnce(params: {
  model: string;
  apiKey: string;
  system?: string;
  user: string;
  jsonMode?: boolean;
  temperature?: number;
}): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90000);
  try {
    const resp = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.apiKey}`,
      },
      body: JSON.stringify({
        model: params.model,
        messages: [
          ...(params.system ? [{ role: 'system', content: params.system }] : []),
          { role: 'user', content: params.user },
        ],
        temperature: params.temperature ?? 0.6,
        max_completion_tokens: 8192,
        ...(params.jsonMode ? { response_format: { type: 'json_object' } } : {}),
      }),
      signal: controller.signal,
    });
    const data: any = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      const msg =
        data?.error?.message || data?.error || `Groq menjawab HTTP ${resp.status}.`;
      const err: any = new Error(String(msg));
      err.status = resp.status;
      err.code = resp.status;
      throw err;
    }
    const text = String(data?.choices?.[0]?.message?.content || '').trim();
    if (!text) throw new Error('Model Groq tidak memulangkan kandungan.');
    return text;
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      const e: any = new Error('Groq timeout (90 saat).');
      e.status = 504;
      e.code = 504;
      throw e;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function extractJson(rawText: string): string {
  let t = String(rawText || '').trim();
  t = t.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  const first = t.indexOf('{');
  const last = t.lastIndexOf('}');
  if (first >= 0 && last > first) t = t.slice(first, last + 1);
  return t;
}

const RPH_JSON_SPEC = `
FORMAT JAWAPAN WAJIB: Pulangkan HANYA satu objek JSON (tanpa markdown, tanpa teks luar JSON) dengan SEMUA medan berikut:
- aliran (string: KSSR/KSSM/KSSRPK/KSSMPK), tempohMinit (integer), bilanganMurid (string), mataPelajaran (string), tahunTingkatan (string), tajuk (string), standardKandungan (string), standardPembelajaran (string)
- domainLabel1, domainNilai1, domainLabel2, domainNilai2, domainLabel3, domainNilai3 (string)
- nilaiTambah (string), pembentukanKarakter (string)
- sloganHeader (string, 4-6 patah perkataan), sloganFooter (string), lencanaFooter (string, 3-5 patah perkataan)
- heroBuiltinKey (string, salah satu daripada senarai builtinKey yang diberi)
- objektifPembelajaran (array string, 2-3 item), kriteriaKejayaan (array string, 3-4 item), bahanBantuMengajar (array string, 4-5 item)
- kadBbmVisual (array tepat 4 objek {label: string 1-2 patah perkataan HURUF BESAR, iconKey: string})
- elemenPengajaran (objek {pendekatan, pak21, emk, kemahiranBerfikirLabel, kemahiranBerfikir, nilaiMurni, elemenKhasLabel, elemenKhas})
- penilaian (objek {kaedah, aspekDinilai: array string, instrumen})
- langkahPdP (array tepat 4 objek {fasa, minit: integer, tajukAktiviti, langkah: array string, gelembungDialog, builtinKey})
- pemulihan (array string), pengayaan (array string)
- tajukKeselamatan (string), keselamatan (array string), lencanaKeselamatan (string)
- refleksiKekuatan (string, 1 ayat), refleksiKekangan (string, 1 ayat), cadanganPenambahbaikan (string, 1-2 ayat)
`;

async function groqChat(
  params: {
    system?: string;
    user: string;
    jsonMode?: boolean;
    temperature?: number;
  },
  onProgress?: (msg: string) => void
): Promise<string> {
  const keys = requireGroqKeys();
  const attempts: { model: string; delayMs: number; notice?: string }[] = [
    { model: GROQ_MODEL, delayMs: 0 },
    {
      model: GROQ_MODEL_FALLBACK,
      delayMs: 1200,
      notice: 'Beban pelayan tinggi — beralih ke model pantas alternatif...',
    },
    {
      model: GROQ_MODEL,
      delayMs: 2200,
      notice: 'Pelayan AI masih sibuk — mencuba semula secara automatik (percubaan 3/5)...',
    },
    {
      model: GROQ_MODEL_FALLBACK,
      delayMs: 3200,
      notice: 'Mencuba semula melalui model pantas alternatif (percubaan 4/5)...',
    },
    {
      model: GROQ_MODEL_FALLBACK,
      delayMs: 4200,
      notice: 'Percubaan terakhir sedang dijalankan — tunggu sebentar...',
    },
  ];

  let lastErr: any;
  for (let i = 0; i < attempts.length; i += 1) {
    const attempt = attempts[i];
    if (attempt.delayMs > 0) {
      if (attempt.notice) onProgress?.(attempt.notice);
      const jitter = Math.floor(Math.random() * 400);
      await sleep(attempt.delayMs + jitter);
    }
    for (let k = 0; k < keys.length; k += 1) {
      try {
        return await groqChatOnce({
          model: attempt.model,
          apiKey: keys[k],
          system: params.system,
          user: params.user,
          jsonMode: params.jsonMode,
          temperature: params.temperature,
        });
      } catch (err: any) {
        lastErr = err;
        const code = Number(err?.status || err?.code || 0);
        const isKeyProblem = code === 401 || code === 403;
        const isTransient = isTransientAiError(err);
        if (isKeyProblem && k < keys.length - 1) continue;
        if (code === 429 && k < keys.length - 1) continue;
        if (isTransient) break;
        throw err;
      }
    }
    if (i === attempts.length - 1) break;
    if (lastErr && !isTransientAiError(lastErr)) throw lastErr;
  }
  throw lastErr || new Error('Groq tidak menjawab.');
}

export function sanitizeSvgOutput(rawText: string): string | null {
  const match = rawText.match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) return null;
  let svg = match[0];
  svg = svg
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[\s\S]*?<\/object>/gi, '')
    .replace(/<embed[\s\S]*?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(['"])[\s\S]*?\1/gi, '')
    .replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/data:text\/html/gi, '');
  if (!/viewBox=/i.test(svg)) {
    svg = svg.replace('<svg', '<svg viewBox="0 0 240 160"');
  }
  svg = svg.replace(/<svg([^>]*)>/i, (_full, attrs: string) => {
    const cleaned = attrs
      .replace(/\s(width|height)\s*=\s*(['"]).*?\2/gi, '')
      .trim();
    return `<svg ${cleaned} class="w-full h-full">`;
  });
  return svg;
}

const VALID_BUILTIN_KEYS = [
  'pj-mascot',
  'pj-pass',
  'pj-team',
  'pj-warmup',
  'pj-cooldown',
  'sains-lab',
  'sains-plant',
  'math-blocks',
  'math-chart',
  'bahasa-book',
  'bahasa-group',
  'pkhas-care',
  'seni-palette',
  'umum-teacher',
  'umum-students',
  'umum-reflect',
] as const;

const VALID_ICON_KEYS = [
  'book',
  'ball',
  'cone',
  'card',
  'whistle',
  'beaker',
  'ruler',
  'tablet',
  'pencil',
  'chart',
  'blocks',
  'speaker',
] as const;

export type GenerateRphInput = RphGenerationInput & {
  gayaRekaan?: string;
  gayaPromptLabel?: string;
};

export async function generateRph(
  input: GenerateRphInput,
  onProgress?: (msg: string) => void
): Promise<RphDocument> {
  const rawPromptBebas = String(input.promptBebas || '').trim();
  const promptBebasAktif = input.promptBebasAktif !== false;
  const modPromptBebas = input.modPromptBebas === 'sahaja' ? 'sahaja' : 'gabung';
  const promptBebas = promptBebasAktif ? rawPromptBebas : '';
  const ignoreLowerForm = promptBebasAktif && modPromptBebas === 'sahaja';

  const lockedFields: Record<string, boolean> =
    input.lockedFields && typeof input.lockedFields === 'object' ? input.lockedFields : {};
  const isLocked = (k: string) => Boolean((lockedFields as Record<string, boolean>)[k]);

  const aliran = String(input.aliran || 'KSSR').trim();
  const mataPelajaran = String(input.mataPelajaran || '').trim();
  const tahunTingkatan = String(input.tahunTingkatan || '').trim();
  const tarikhPdP = String(input.tarikhPdP || '').trim();
  const masaPdP = String(input.masaPdP || '').trim();
  const tempohMinit = Math.max(15, Math.min(180, Number(input.tempohMinit) || 30));
  const bilanganMurid = String(input.bilanganMurid || '').trim();
  const tajuk = String(input.tajuk || '').trim();
  const standardKandungan = String(input.standardKandungan || '').trim();
  const standardPembelajaran = String(input.standardPembelajaran || '').trim();
  const modNilaiTambah = input.modNilaiTambah === 'manual' ? 'manual' : 'auto';
  const modFokusTambahan = input.modFokusTambahan === 'manual' ? 'manual' : 'auto';
  const modRefleksiInput = input.modRefleksi === 'auto' ? 'auto' : 'kosong';
  const rawNilaiTambah = String(input.nilaiTambah || '').trim();
  const rawFokusTambahan = String(input.fokusTambahan || '').trim();
  const nilaiTambah = modNilaiTambah === 'manual' ? rawNilaiTambah : '';
  const fokusTambahan = modFokusTambahan === 'manual' ? rawFokusTambahan : '';
  const inklusifMbpk = Boolean(input.inklusifMbpk) || aliran === 'KSSRPK' || aliran === 'KSSMPK';
  const gayaPromptId = String(input.gayaPromptId || 'infografik-ceria').trim();
  const gayaPromptTeks = String(input.gayaPromptTeks || '').trim();
  const gayaRekaan = String(input.gayaRekaan || 'poster-ceria').trim();
  const gayaPromptLabel = String(input.gayaPromptLabel || '').trim();

  const lockedConstraints: string[] = [];
  if (isLocked('aliran')) lockedConstraints.push(`- Aliran Kurikulum (DIKUNCI): ${aliran}`);
  if (isLocked('mataPelajaran') && mataPelajaran) lockedConstraints.push(`- Mata Pelajaran (DIKUNCI): ${mataPelajaran}`);
  if (isLocked('tahunTingkatan') && tahunTingkatan) lockedConstraints.push(`- Tahun / Tingkatan (DIKUNCI): ${tahunTingkatan}`);
  if (isLocked('tempohMinit')) lockedConstraints.push(`- Tempoh PdP (DIKUNCI): ${tempohMinit} minit`);
  if (isLocked('bilanganMurid') && bilanganMurid) lockedConstraints.push(`- Bilangan Murid (DIKUNCI): ${bilanganMurid}`);
  if (isLocked('tajuk') && tajuk) lockedConstraints.push(`- Tajuk / Topik (DIKUNCI): ${tajuk}`);
  if (isLocked('standardKandungan') && standardKandungan) lockedConstraints.push(`- Standard Kandungan (DIKUNCI): ${standardKandungan}`);
  if (isLocked('standardPembelajaran') && standardPembelajaran) lockedConstraints.push(`- Standard Pembelajaran (DIKUNCI): ${standardPembelajaran}`);
  if (isLocked('nilaiTambah') && modNilaiTambah === 'manual' && rawNilaiTambah) {
    lockedConstraints.push(`- Nilai Tambah / EMK (DIKUNCI): ${rawNilaiTambah}`);
  }
  if (isLocked('fokusTambahan') && modFokusTambahan === 'manual' && rawFokusTambahan) {
    lockedConstraints.push(`- Catatan / Fokus Aktiviti Khas (DIKUNCI): ${rawFokusTambahan}`);
  }
  if (isLocked('modRefleksi')) {
    lockedConstraints.push(`- Mod Refleksi Guru (DIKUNCI): ${modRefleksiInput === 'auto' ? 'Auto Refleksi (jana draf lengkap)' : 'Refleksi Kosong'}`);
  }
  if (isLocked('inklusifMbpk')) {
    lockedConstraints.push(`- Penyesuaian Inklusif / MBPK (DIKUNCI): ${Boolean(input.inklusifMbpk) ? 'Ya' : 'Tidak'}`);
  }

  if (ignoreLowerForm && !promptBebas) {
    throw new Error(
      'Mod "Abaikan Borang Bawah" aktif. Sila tulis subjek, topik atau idea RPH di dalam kotak Prompt Bebas.'
    );
  }
  if (!promptBebas && (!mataPelajaran || !standardPembelajaran)) {
    throw new Error(
      'Sila isi kotak Prompt Bebas atau lengkapkan sekurang-kurangnya Mata Pelajaran dan Standard Pembelajaran (DSKP).'
    );
  }

  const systemInstruction = `Anda ialah pakar kurikulum Kementerian Pendidikan Malaysia (KPM) untuk KSSR, KSSM, serta Pendidikan Khas (KSSRPK/KSSMPK).
Tugas anda ialah menjana Rancangan Pengajaran Harian (RPH) infografik yang sangat kemas, tepat dari segi pedagogi, tiada kesilapan ejaan Bahasa Melayu, dan seragam antara semua bahagian.

PERATURAN KETEKALAN WAJIB:
1. JUMLAH MINIT TEPAT: Terdapat 4 fasa dalam langkahPdP. Jumlah medan "minit" bagi kesemua 4 fasa MESTI tepat sama dengan tempohMinit (${ignoreLowerForm ? 'mengikut tempoh dalam Prompt Bebas atau 60 minit jika tidak dinyatakan' : `${tempohMinit} minit`}).
2. KESELARASAN KEMAHIRAN & ALATAN: Semua alatan dalam bahanBantuMengajar MESTI digunakan secara nyata di dalam langkahPdP atau pemulihan/pengayaan. Jangan bercanggah antara aktiviti, ilustrasi dan penilaian (contohnya jika menggunakan tangan, jangan sebut menendang; jika subjek akademik, gunakan kemahiran yang tepat).
3. INTEGRASI NILAI TAMBAH: Jika guru menetapkan nilaiTambah secara manual, guna nilai tersebut; jika mod auto atau tiada dinyatakan, pilih SATU Nilai Tambah / Fokus Merentas Kurikulum yang paling relevan dengan subjek dan DSKP. WAJIB kaitkan nilaiTambah secara eksplisit di dalam salah satu langkahPdP serta sloganFooter.
4. PENDIDIKAN JASMANI: Jika subjek melibatkan Pendidikan Jasmani / aktiviti fizikal, sertakan regangan/memanaskan badan ringkas pada fasa awal dan penyejukan badan pada penghujung fasa akhir (selepas aktiviti pengukuhan).
5. PENDIDIKAN KHAS / MBPK: Jika aliran ialah KSSRPK/KSSMPK atau melibatkan murid Pendidikan Khas (MBPK), sesuaikan objektif dengan keupayaan murid, sertakan bantuan minimum/visual, dan isi elemenKhas dengan strategi MBPK (arahan ringkas, visual, pengulangan, peneguhan positif). Jika aliran arus perdana, gunakan elemenKhasLabel = "Pedagogi Terbeza" dan nyatakan strategi sokongan murid pelbagai aras.
6. DOMAIN PEMBELAJARAN: Sesuaikan domainLabel1/2/3 mengikut subjek (cth. PJ: Psikomotor, Kognitif, Afektif; Sains/Matematik/Bahasa: Kognitif, Kemahiran/Aplikasi, Afektif/Nilai).
7. BAHASA RINGKAS & PADAT: Setiap poin mestilah ringkas, jelas, dan mudah dibaca dalam susun atur infografik poster A4.
8. KOD IKON & ILUSTRASI: Gunakan hanya nilai yang dibenarkan untuk builtinKey dan iconKey.
9. GAYA PROMPT REKA BENTUK RPH: Ikuti arahan gaya reka bentuk & pedagogi yang dipilih guru (${gayaPromptId}) untuk membentuk nada penulisan, tajuk fasa langkahPdP, gelembung dialog, dan struktur aktiviti.
10. SUMBER MAKLUMAT GURU: ${
    ignoreLowerForm
      ? 'Mod PROMPT SAHAJA aktif — jana 100% RPH berdasarkan Prompt Bebas guru sahaja. Ekstrak aliran (KSSR/KSSM/KSSRPK/KSSMPK), mataPelajaran, tahunTingkatan, tempohMinit (lalai 60 jika tiada), bilanganMurid (lalai "25 orang" jika tiada), tajuk, standardKandungan, standardPembelajaran dan idea aktiviti terus daripada Prompt Bebas.'
      : 'Jika guru mengisi nota di dalam "Prompt Bebas / Draf Idea", gabungkan (blend) secara pintar segala maklumat subjek, DSKP, bahan atau draf aktiviti yang ditulis guru bersama borang berstruktur. Medan borang yang kosong hendaklah diekstrak/dijana daripada Prompt Bebas.'
  }`;

  const prompt = ignoreLowerForm
    ? `Jana RPH lengkap 100% berdasarkan Prompt Bebas guru di bawah sahaja (abaikan medan borang lain kecuali perkara yang bertanda DIKUNCI jika ada):
"""
${promptBebas}
"""
${lockedConstraints.length > 0 ? `\nPerkara yang DIKUNCI oleh guru (WAJIB dikekalkan tepat seadanya):\n${lockedConstraints.join('\n')}\n` : ''}
Arahan tambahan:
- Prompt Gaya & Reka Bentuk RPH Dipilih (${gayaPromptId}): ${gayaPromptTeks || 'Gaya poster infografik sekolah berwarna-warni yang mesra murid dengan langkah bernombor dan gelembung dialog bermotivasi.'}
- Pastikan tempohMinit ialah nombor bulat (${isLocked('tempohMinit') ? `WAJIB tepat ${tempohMinit} minit` : '15-180; guna tempoh yang disebut dalam Prompt Bebas atau 60 jika tidak disebut'}) dan jumlah minit keempat-empat fasa langkahPdP MESTI sama dengan tempohMinit tersebut.
- Pastikan aliran ialah salah satu daripada: KSSR, KSSM, KSSRPK, KSSMPK${isLocked('aliran') ? ` (WAJIB ${aliran})` : ' (ekstrak mengikut tahun/tingkatan/pendidikan khas dalam Prompt Bebas)'}.
- Pilih heroBuiltinKey dan langkahPdP[].builtinKey daripada senarai: ${VALID_BUILTIN_KEYS.join(', ')}.
- Pilih kadBbmVisual (tepat 4 item) dengan iconKey daripada senarai: ${VALID_ICON_KEYS.join(', ')}.`
    : `Jana RPH lengkap berdasarkan maklumat guru berikut:
${promptBebas ? `- Prompt Bebas / Nota Campuran / Draf Aktiviti Guru:\n"""\n${promptBebas}\n"""\n` : ''}${lockedConstraints.length > 0 ? `Perkara yang DIKUNCI oleh guru (WAJIB dikekalkan tepat seadanya tanpa diubah suai):\n${lockedConstraints.join('\n')}\n\n` : ''}- Aliran Kurikulum: ${aliran}
- Mata Pelajaran: ${mataPelajaran || '(Kosong — sila ekstrak daripada Prompt Bebas di atas)'}
- Tahun / Tingkatan: ${tahunTingkatan || '(Kosong — sila ekstrak daripada Prompt Bebas atau cadangkan tahap yang sesuai)'}
- Tajuk / Topik: ${tajuk || '(Berdasarkan DSKP dan Prompt Bebas)'}
- Standard Kandungan (SK): ${standardKandungan || '(Ekstrak daripada Prompt Bebas atau rujuk DSKP mata pelajaran)'}
- Standard Pembelajaran (SP): ${standardPembelajaran || '(Kosong — sila ekstrak/rumuskan daripada Prompt Bebas di atas)'}
- Tempoh Masa PdP: ${tempohMinit} minit
- Bilangan Murid: ${bilanganMurid || '25 orang'}
- Nilai Tambah / Fokus Merentas Kurikulum: ${nilaiTambah ? nilaiTambah : 'MOD AUTO AI — Sila pilih sendiri SATU Nilai Tambah/EMK yang paling sesuai dengan subjek, DSKP dan draf guru.'}
- Fokus / Catatan Tambahan Guru: ${fokusTambahan ? fokusTambahan : 'MOD AUTO AI — Sila cadangkan dan laksanakan pendekatan aktiviti PAK21 terbaik (serta gabungkan draf aktiviti guru jika ada di atas).'}
- Prompt Gaya & Reka Bentuk RPH Dipilih (${gayaPromptId}): ${gayaPromptTeks || 'Gaya poster infografik sekolah berwarna-warni yang mesra murid dengan langkah bernombor dan gelembung dialog bermotivasi.'}
- Mod Inklusif / Pendidikan Khas (MBPK): ${inklusifMbpk ? 'Ya' : 'Tidak'}
- Tarikh / Masa: ${tarikhPdP || '-'} | ${masaPdP || '-'}

Pastikan:
- Jika ada draf aktiviti atau nota dalam Prompt Bebas, pastikan idea aktiviti guru tersebut benar-benar dizahirkan dan dimurnikan dalam langkahPdP, BBM, dan objektif.
- langkahPdP mempunyai tepat 4 objek (Fasa 1, Fasa 2, Fasa 3, Fasa 4) yang menepati gaya prompt di atas dan jumlah minit keempat-empatnya ialah ${tempohMinit}.
- Pilih heroBuiltinKey dan langkahPdP[].builtinKey daripada senarai: ${VALID_BUILTIN_KEYS.join(', ')}.
- Pilih kadBbmVisual (tepat 4 item) dengan iconKey daripada senarai: ${VALID_ICON_KEYS.join(', ')}.`;

  const progressStages = [
    'Menghubungi Groq AI dan menganalisis DSKP...',
    'Merangka Objektif Pembelajaran & Kriteria Kejayaan...',
    'Menyusun Langkah PdP serta BBM mengikut minit...',
    'Melengkapkan Pentaksiran, Pemulihan & Pengayaan...',
  ];
  let stageIdx = 0;
  onProgress?.(progressStages[0]);
  const heartbeat = setInterval(() => {
    stageIdx = Math.min(stageIdx + 1, progressStages.length - 1);
    onProgress?.(progressStages[stageIdx]);
  }, 3500);

  try {
    const rawText = await groqChat(
      {
        system: systemInstruction + RPH_JSON_SPEC,
        user: prompt,
        jsonMode: true,
        temperature: 0.6,
      },
      onProgress
    );
    const rawJson = extractJson(rawText);
    if (!rawJson) {
      throw new Error('Model AI tidak memulangkan kandungan RPH.');
    }
    const parsed = JSON.parse(rawJson);

    const validStreams = ['KSSR', 'KSSM', 'KSSRPK', 'KSSMPK'];
    const parsedStream = validStreams.includes(String(parsed.aliran || '').trim())
      ? String(parsed.aliran).trim()
      : 'KSSR';
    const resolvedTempoh =
      isLocked('tempohMinit') || !ignoreLowerForm
        ? tempohMinit
        : Math.max(15, Math.min(180, Number(parsed.tempohMinit) || 60));

    const stepsRaw = Array.isArray(parsed.langkahPdP) ? parsed.langkahPdP.slice(0, 4) : [];
    const totalRaw = stepsRaw.reduce((acc: number, s: { minit?: number }) => acc + (Number(s.minit) || 0), 0);
    if (stepsRaw.length > 0 && totalRaw !== resolvedTempoh) {
      const diff = resolvedTempoh - totalRaw;
      const targetIdx = Math.min(2, stepsRaw.length - 1);
      stepsRaw[targetIdx].minit = Math.max(2, (Number(stepsRaw[targetIdx].minit) || 5) + diff);
    }

    const safeBuiltin = (key: string, fallback: string) =>
      (VALID_BUILTIN_KEYS as readonly string[]).includes(key) ? key : fallback;
    const safeIcon = (key: string) =>
      (VALID_ICON_KEYS as readonly string[]).includes(key) ? key : 'book';

    const now = new Date().toISOString();
    const resolvedAliran = isLocked('aliran') || !ignoreLowerForm ? aliran : parsedStream;
    const resolvedSubjek =
      isLocked('mataPelajaran') && mataPelajaran
        ? mataPelajaran
        : ignoreLowerForm
          ? parsed.mataPelajaran || 'Mata Pelajaran'
          : mataPelajaran || parsed.mataPelajaran || 'Mata Pelajaran';
    const resolvedTahun =
      isLocked('tahunTingkatan') && tahunTingkatan
        ? tahunTingkatan
        : ignoreLowerForm
          ? parsed.tahunTingkatan || 'Tahun 1'
          : tahunTingkatan || parsed.tahunTingkatan || 'Tahun 1';
    const resolvedSp =
      isLocked('standardPembelajaran') && standardPembelajaran
        ? standardPembelajaran
        : ignoreLowerForm
          ? parsed.standardPembelajaran || 'Merujuk DSKP semasa'
          : standardPembelajaran || parsed.standardPembelajaran || 'Merujuk DSKP semasa';
    const resolvedSk =
      isLocked('standardKandungan') && standardKandungan
        ? standardKandungan
        : ignoreLowerForm
          ? parsed.standardKandungan || 'Merujuk DSKP semasa'
          : parsed.standardKandungan || standardKandungan || 'Merujuk DSKP semasa';
    const resolvedTajuk =
      isLocked('tajuk') && tajuk
        ? tajuk
        : ignoreLowerForm
          ? parsed.tajuk || resolvedSubjek
          : parsed.tajuk || tajuk || resolvedSubjek;
    const resolvedBilMurid =
      isLocked('bilanganMurid') && bilanganMurid
        ? bilanganMurid
        : ignoreLowerForm
          ? parsed.bilanganMurid || '25 orang'
          : bilanganMurid || parsed.bilanganMurid || '25 orang';
    const resolvedTarikh =
      isLocked('tarikhPdP') && tarikhPdP
        ? tarikhPdP
        : ignoreLowerForm
          ? new Date().toLocaleDateString('ms-MY')
          : tarikhPdP || new Date().toLocaleDateString('ms-MY');
    const resolvedMasa =
      isLocked('masaPdP') && masaPdP
        ? masaPdP
        : ignoreLowerForm
          ? 'Mengikut jadual'
          : masaPdP || '08:00 - 08:30 pagi';
    const resolvedNilaiTambah =
      isLocked('nilaiTambah') && modNilaiTambah === 'manual' && rawNilaiTambah
        ? rawNilaiTambah
        : nilaiTambah || parsed.nilaiTambah || 'Kelestarian & Nilai Murni';

    const resolvedModRefleksi =
      isLocked('modRefleksi') || !ignoreLowerForm
        ? modRefleksiInput === 'auto'
          ? 'draf'
          : 'kosong'
        : 'kosong';

    const documentPayload: RphDocument = {
      id: `rph-${Date.now()}`,
      tarikhCipta: now,
      kemasKiniTerakhir: now,
      temaWarna: input.temaWarna || 'pj-ceria',
      gayaRekaan: gayaRekaan as RphDocument['gayaRekaan'],
      gayaPromptLabel: gayaPromptLabel || undefined,
      modRefleksi: resolvedModRefleksi,
      aliran: resolvedAliran as RphDocument['aliran'],
      mataPelajaran: resolvedSubjek,
      tahunTingkatan: resolvedTahun,
      tarikhPdP: resolvedTarikh,
      masaPdP: resolvedMasa,
      tempohMinit: resolvedTempoh,
      bilanganMurid: resolvedBilMurid,
      tajuk: resolvedTajuk,
      standardKandungan: resolvedSk,
      standardPembelajaran: resolvedSp,
      domainLabel1: parsed.domainLabel1 || 'Kognitif',
      domainNilai1: parsed.domainNilai1 || '',
      domainLabel2: parsed.domainLabel2 || 'Kemahiran',
      domainNilai2: parsed.domainNilai2 || '',
      domainLabel3: parsed.domainLabel3 || 'Afektif',
      domainNilai3: parsed.domainNilai3 || '',
      nilaiTambah: resolvedNilaiTambah,
      pembentukanKarakter: parsed.pembentukanKarakter || 'Berdaya Tahan & Ingin Tahu',
      sloganHeader: parsed.sloganHeader || 'Murid Aktif, Minda Cerdas, Masa Depan Gemilang',
      sloganFooter: parsed.sloganFooter || 'Belajar Bermakna, Berilmu dan Berakhlak Mulia',
      lencanaFooter: parsed.lencanaFooter || 'Pendidikan Berkualiti Tanggungjawab Bersama',
      ilustrasiHero: {
        mode: 'builtin',
        builtinKey: safeBuiltin(parsed.heroBuiltinKey, 'umum-students') as RphDocument['ilustrasiHero']['builtinKey'],
      },
      objektifPembelajaran: parsed.objektifPembelajaran ?? [],
      kriteriaKejayaan: parsed.kriteriaKejayaan ?? [],
      bahanBantuMengajar: parsed.bahanBantuMengajar ?? [],
      kadBbmVisual: (parsed.kadBbmVisual ?? []).slice(0, 4).map((k: { label?: string; iconKey?: string }) => ({
        label: (k.label || 'BAHAN').toUpperCase(),
        iconKey: safeIcon(k.iconKey || 'book') as RphDocument['kadBbmVisual'][number]['iconKey'],
      })),
      elemenPengajaran: parsed.elemenPengajaran,
      penilaian: parsed.penilaian,
      langkahPdP: stepsRaw.map((s: any, idx: number) => ({
        id: `step-${idx + 1}`,
        fasa: s.fasa || `AKTIVITI ${idx + 1}`,
        minit: Number(s.minit) || 5,
        tajukAktiviti: s.tajukAktiviti || 'Aktiviti Pembelajaran',
        langkah: Array.isArray(s.langkah) ? s.langkah : [],
        gelembungDialog: s.gelembungDialog || 'Teruskan usaha anda!',
        ilustrasi: {
          mode: 'builtin',
          builtinKey: safeBuiltin(s.builtinKey, idx === 0 ? 'umum-teacher' : idx === 3 ? 'umum-reflect' : 'umum-students') as RphDocument['langkahPdP'][number]['ilustrasi']['builtinKey'],
        },
      })),
      pemulihan: parsed.pemulihan ?? [],
      pengayaan: parsed.pengayaan ?? [],
      tajukKeselamatan: parsed.tajukKeselamatan || 'KESELAMATAN & PENGURUSAN',
      keselamatan: parsed.keselamatan ?? [],
      lencanaKeselamatan: parsed.lencanaKeselamatan || 'Patuhi peraturan kelas!',
      refleksiGuru: {
        bilanganHadir: '',
        capaiObjektif: '',
        belumCapai: '',
        kekuatan: parsed.refleksiKekuatan || '',
        kekangan: parsed.refleksiKekangan || '',
        cadanganPenambahbaikan: parsed.cadanganPenambahbaikan || '',
      },
    };
    return documentPayload;
  } catch (err: any) {
    throw new Error(formatGroqError(err, 'Ralat berlaku semasa menjana RPH dengan Groq AI.'));
  } finally {
    clearInterval(heartbeat);
  }
}

export async function generateIllustration(
  params: { subjek: string; tajuk: string; aktiviti: string; aliran?: string },
  onProgress?: (msg: string) => void
): Promise<string> {
  const { subjek, tajuk, aktiviti, aliran } = params;
  if (!subjek || !aktiviti) {
    throw new Error('Maklumat subjek dan aktiviti diperlukan.');
  }
  const prompt = `Hasilkan SATU kod SVG vektor kartun pendidikan sekolah Malaysia yang berwarna-warni, ceria, kemas dan mesra kanak-kanak untuk poster infografik.
Konteks:
- Subjek: ${String(subjek)}
- Aliran: ${String(aliran || 'KSSR')}
- Tajuk: ${String(tajuk || '')}
- Adegan Aktiviti: ${String(aktiviti)}

Keperluan Teknikal SVG:
1. Pulangkan HANYA kod <svg viewBox="0 0 240 160" xmlns="http://www.w3.org/2000/svg">...</svg> tanpa markdown atau teks tambahan.
2. Gunakan bentuk vektor bersih (<rect>, <circle>, <ellipse>, <path>, <polygon>, <line>) dengan warna ceria terang dan garisan luar lembut (#1e293b, stroke-width="2").
3. Lukiskan murid/guru atau objek pembelajaran yang jelas mewakili aktiviti tersebut di atas latar lembut.
4. JANGAN sertakan <script>, <foreignObject>, atau pengendali acara.`;

  onProgress?.('Melukis ilustrasi vektor SVG...');
  try {
    const svgText = await groqChat(
      {
        system: 'Anda penjana SVG sahaja. Pulangkan HANYA kod <svg>...</svg>, tanpa markdown atau teks lain.',
        user: prompt,
        jsonMode: false,
        temperature: 0.7,
      },
      onProgress
    );
    const svg = sanitizeSvgOutput(svgText);
    if (!svg) {
      throw new Error('Tidak dapat menghasilkan ilustrasi SVG yang sah. Sila cuba lagi.');
    }
    return svg;
  } catch (err: any) {
    throw new Error(formatGroqError(err, 'Gagal menjana ilustrasi AI.'));
  }
}
