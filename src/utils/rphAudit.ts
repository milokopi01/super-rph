import { AuditIssue, AuditReport, RphDocument } from '../types/rph';

export function auditRph(rph: RphDocument): AuditReport {
  const isu: AuditIssue[] = [];
  let penalti = 0;

  // 1. Semakan jumlah minit langkah vs tempoh PdP
  const jumlahMinitLangkah = rph.langkahPdP.reduce(
    (sum, step) => sum + (Number(step.minit) || 0),
    0
  );
  if (jumlahMinitLangkah === rph.tempohMinit) {
    isu.push({
      id: 'masa-ok',
      tahap: 'ok',
      kategori: 'Peruntukan Masa',
      mesej: `Jumlah masa langkah PdP (${jumlahMinitLangkah} minit) sepadan tepat dengan tempoh kelas.`,
    });
  } else {
    penalti += 20;
    const beza = rph.tempohMinit - jumlahMinitLangkah;
    isu.push({
      id: 'masa-tidak-sepadan',
      tahap: 'ralat',
      kategori: 'Peruntukan Masa',
      mesej: `Jumlah masa langkah ialah ${jumlahMinitLangkah} minit sedangkan tempoh PdP ialah ${rph.tempohMinit} minit (${beza > 0 ? `kurang ${beza}` : `lebih ${Math.abs(beza)}`} minit).`,
      cadangan: 'Laraskan minit pada langkah aktiviti utama supaya berjumlah tepat.',
      bolehBaikiAutomatik: true,
    });
  }

  // 2. Semakan integrasi Nilai Tambah dalam langkah atau objektif
  const teksLangkahGabung = [
    ...rph.objektifPembelajaran,
    ...rph.kriteriaKejayaan,
    ...rph.langkahPdP.flatMap((s) => [s.tajukAktiviti, ...s.langkah, s.gelembungDialog]),
    ...rph.keselamatan,
  ]
    .join(' ')
    .toLowerCase();

  const nilaiTambahTokens = rph.nilaiTambah
    .toLowerCase()
    .replace(/[()]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !['dan', 'atau', 'yang', 'dalam', 'untuk', 'nilai', 'pendidikan'].includes(w));

  const nilaiTambahDisepadukan =
    nilaiTambahTokens.length === 0 ||
    nilaiTambahTokens.some((tok) => teksLangkahGabung.includes(tok));

  if (nilaiTambahDisepadukan) {
    isu.push({
      id: 'nilai-tambah-ok',
      tahap: 'ok',
      kategori: 'Integrasi Nilai Tambah',
      mesej: `Nilai tambah "${rph.nilaiTambah}" disepadukan secara aktif dalam aktiviti PdP.`,
    });
  } else {
    penalti += 15;
    isu.push({
      id: 'nilai-tambah-terputus',
      tahap: 'amaran',
      kategori: 'Integrasi Nilai Tambah',
      mesej: `Nilai tambah "${rph.nilaiTambah}" tercatat di maklumat pengajaran tetapi belum disebut dalam mana-mana langkah PdP.`,
      cadangan: 'Sertakan kaitan ringkas nilai tambah ini dalam Set Induksi atau Penutup.',
    });
  }

  // 3. Semakan penggunaan BBM dalam aktiviti
  const bbmTidakDigunakan: string[] = [];
  for (const item of rph.bahanBantuMengajar) {
    const kataKunci = item
      .toLowerCase()
      .replace(/[()/,]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !['sebagai', 'untuk', 'dengan', 'atau', 'yang', 'bahan'].includes(w));
    const dijumpai = kataKunci.some((k) => teksLangkahGabung.includes(k));
    if (!dijumpai && kataKunci.length > 0) {
      bbmTidakDigunakan.push(item);
    }
  }

  if (bbmTidakDigunakan.length === 0 && rph.bahanBantuMengajar.length > 0) {
    isu.push({
      id: 'bbm-ok',
      tahap: 'ok',
      kategori: 'Penggunaan BBM',
      mesej: 'Semua Bahan Bantu Mengajar (BBM) dirujuk dalam langkah atau keselamatan PdP.',
    });
  } else if (bbmTidakDigunakan.length > 0) {
    penalti += 10;
    isu.push({
      id: 'bbm-tercicir',
      tahap: 'amaran',
      kategori: 'Penggunaan BBM',
      mesej: `BBM berikut belum disebut dalam langkah aktiviti: ${bbmTidakDigunakan.join(', ')}.`,
      cadangan: 'Pastikan setiap BBM yang disenaraikan digunakan secara nyata dalam aktiviti murid.',
    });
  }

  // 4. Semakan konflik tangan vs tendang (khusus Pendidikan Jasmani)
  const sebutTangan = /tolakan dua tangan|kedua-dua tangan|baling|sambut dengan tangan|menangkap bola/i.test(
    teksLangkahGabung
  );
  const sebutTendang = /\btendang\b|\bmenendang\b|\bkaki\b/i.test(teksLangkahGabung);
  if (sebutTangan && sebutTendang) {
    penalti += 15;
    isu.push({
      id: 'konflik-kemahiran',
      tahap: 'amaran',
      kategori: 'Keselarasan Kemahiran',
      mesej: 'Terdapat campuran istilah kemahiran tangan dan menendang (kaki) dalam RPH yang sama.',
      cadangan: 'Pastikan fokus kemahiran seragam antara Aktiviti 1, Aktiviti 2, Pemulihan dan Penilaian.',
    });
  }

  // 5. Semakan aliran Pendidikan Khas (MBPK)
  const isPkhas = rph.aliran === 'KSSRPK' || rph.aliran === 'KSSMPK';
  if (isPkhas) {
    const adaElemenKhas = rph.elemenPengajaran.elemenKhas.trim().length > 10;
    const adaPemulihan = rph.pemulihan.length >= 2;
    if (adaElemenKhas && adaPemulihan) {
      isu.push({
        id: 'mbpk-ok',
        tahap: 'ok',
        kategori: 'Sokongan MBPK',
        mesej: 'Elemen Pendidikan Khas dan strategi pemulihan terbeza telah dilengkapkan.',
      });
    } else {
      penalti += 15;
      isu.push({
        id: 'mbpk-kurang',
        tahap: 'ralat',
        kategori: 'Sokongan MBPK',
        mesej: 'Aliran Pendidikan Khas memerlukan penerangan Elemen Pendidikan Khas dan strategi Pemulihan yang jelas.',
      });
    }
  }

  // 6. Semakan Pendidikan Jasmani: pemanasan & penyejukan badan
  if (/jasmani|sukan|pj/i.test(rph.mataPelajaran)) {
    const teksAwal = (rph.langkahPdP[0]?.langkah.join(' ') + ' ' + rph.langkahPdP[0]?.tajukAktiviti).toLowerCase();
    const teksAkhir = (
      (rph.langkahPdP[rph.langkahPdP.length - 1]?.langkah.join(' ') || '') +
      ' ' +
      (rph.langkahPdP[rph.langkahPdP.length - 1]?.tajukAktiviti || '')
    ).toLowerCase();
    const adaPemanasan = /panas|regang|pemanasan/.test(teksAwal);
    const adaPenyejukan = /sejuk|penyejukan|rehat|nafas/.test(teksAkhir);

    if (!adaPemanasan || !adaPenyejukan) {
      penalti += 10;
      isu.push({
        id: 'pj-fasa-fizikal',
        tahap: 'amaran',
        kategori: 'Protokol PJ',
        mesej: !adaPemanasan
          ? 'Fasa awal Pendidikan Jasmani disarankan menyertakan aktiviti memanaskan badan atau regangan ringan.'
          : 'Fasa akhir Pendidikan Jasmani perlu diakhiri dengan aktiviti penyejukan badan.',
      });
    } else {
      isu.push({
        id: 'pj-fasa-ok',
        tahap: 'ok',
        kategori: 'Protokol PJ',
        mesej: 'Urutan pemanasan badan di awal dan penyejukan badan di akhir PdP lengkap.',
      });
    }
  }

  // 7. Semakan Refleksi & Metadata asas
  if (!rph.standardKandungan.trim() || !rph.standardPembelajaran.trim()) {
    penalti += 15;
    isu.push({
      id: 'dskp-kosong',
      tahap: 'ralat',
      kategori: 'Maklumat DSKP',
      mesej: 'Standard Kandungan atau Standard Pembelajaran DSKP masih kosong.',
    });
  }

  const skorKetekalan = Math.max(40, 100 - penalti);
  return {
    skorKetekalan,
    jumlahMinitLangkah,
    isu,
  };
}

export function autoFixMinutes(rph: RphDocument): RphDocument {
  if (rph.langkahPdP.length === 0) return rph;
  const totalCurrent = rph.langkahPdP.reduce((s, step) => s + (Number(step.minit) || 0), 0);
  const diff = rph.tempohMinit - totalCurrent;
  if (diff === 0) return rph;

  const targetIdx = Math.min(2, rph.langkahPdP.length - 1);
  const updatedSteps = rph.langkahPdP.map((step, idx) => {
    if (idx !== targetIdx) return step;
    const nextMin = Math.max(2, step.minit + diff);
    return { ...step, minit: nextMin };
  });

  // If clamping caused remaining mismatch, adjust first available step
  const newSum = updatedSteps.reduce((s, step) => s + step.minit, 0);
  if (newSum !== rph.tempohMinit) {
    updatedSteps[0] = {
      ...updatedSteps[0],
      minit: Math.max(1, updatedSteps[0].minit + (rph.tempohMinit - newSum)),
    };
  }

  return {
    ...rph,
    langkahPdP: updatedSteps,
    kemasKiniTerakhir: new Date().toISOString(),
  };
}
