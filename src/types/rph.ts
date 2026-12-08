export type CurriculumStream = 'KSSR' | 'KSSM' | 'KSSRPK' | 'KSSMPK';

export type SubjectThemeId =
  | 'pj-ceria'
  | 'sains-stem'
  | 'bahasa-klasik'
  | 'matematik-cerdas'
  | 'pkhas-harmoni'
  | 'rasmi-cetakan';

export type RphDesignPromptId =
  | 'infografik-ceria'
  | 'pak21-stesen'
  | 'inkuiri-5e'
  | 'gamifikasi-misi'
  | 'inklusif-mbpk'
  | 'didik-hibur'
  | 'kbat-penyelesaian'
  | 'minimalis-korporat'
  | 'custom';

export type PosterLayoutStyle =
  | 'poster-ceria'
  | 'kad-stesen'
  | 'misi-gamifikasi'
  | 'inklusif-lembut'
  | 'korporat-kemas';

export type BuiltinIllustrationKey =
  | 'pj-mascot'
  | 'pj-pass'
  | 'pj-team'
  | 'pj-warmup'
  | 'pj-cooldown'
  | 'sains-lab'
  | 'sains-plant'
  | 'math-blocks'
  | 'math-chart'
  | 'bahasa-book'
  | 'bahasa-group'
  | 'pkhas-care'
  | 'seni-palette'
  | 'umum-teacher'
  | 'umum-students'
  | 'umum-reflect';

export interface StepIllustration {
  mode: 'builtin' | 'ai-svg' | 'upload';
  builtinKey: BuiltinIllustrationKey;
  customSvg?: string;
  uploadedDataUrl?: string;
}

export interface BbmVisualCard {
  label: string;
  iconKey:
    | 'book'
    | 'ball'
    | 'cone'
    | 'card'
    | 'whistle'
    | 'beaker'
    | 'ruler'
    | 'tablet'
    | 'pencil'
    | 'chart'
    | 'blocks'
    | 'speaker';
}

export interface RphStep {
  id: string;
  fasa: string;
  minit: number;
  tajukAktiviti: string;
  langkah: string[];
  gelembungDialog: string;
  ilustrasi: StepIllustration;
}

export interface RphDocument {
  id: string;
  tarikhCipta: string;
  kemasKiniTerakhir: string;
  temaWarna: SubjectThemeId;
  gayaRekaan?: PosterLayoutStyle;
  gayaPromptLabel?: string;
  modRefleksi: 'kosong' | 'draf';
  aliran: CurriculumStream;
  mataPelajaran: string;
  tahunTingkatan: string;
  tarikhPdP: string;
  masaPdP: string;
  tempohMinit: number;
  bilanganMurid: string;
  tajuk: string;
  standardKandungan: string;
  standardPembelajaran: string;
  domainLabel1: string;
  domainNilai1: string;
  domainLabel2: string;
  domainNilai2: string;
  domainLabel3: string;
  domainNilai3: string;
  nilaiTambah: string;
  pembentukanKarakter: string;
  sloganHeader: string;
  sloganFooter: string;
  lencanaFooter: string;
  ilustrasiHero: StepIllustration;
  objektifPembelajaran: string[];
  kriteriaKejayaan: string[];
  bahanBantuMengajar: string[];
  kadBbmVisual: BbmVisualCard[];
  elemenPengajaran: {
    pendekatan: string;
    pak21: string;
    emk: string;
    kemahiranBerfikirLabel: string;
    kemahiranBerfikir: string;
    nilaiMurni: string;
    elemenKhasLabel: string;
    elemenKhas: string;
  };
  penilaian: {
    kaedah: string;
    aspekDinilai: string[];
    instrumen: string;
  };
  langkahPdP: RphStep[];
  pemulihan: string[];
  pengayaan: string[];
  tajukKeselamatan: string;
  keselamatan: string[];
  lencanaKeselamatan: string;
  refleksiGuru: {
    bilanganHadir: string;
    capaiObjektif: string;
    belumCapai: string;
    kekuatan: string;
    kekangan: string;
    cadanganPenambahbaikan: string;
  };
}

export type LockableInputField =
  | 'aliran'
  | 'temaWarna'
  | 'gayaPrompt'
  | 'promptBebas'
  | 'mataPelajaran'
  | 'tahunTingkatan'
  | 'tempohMinit'
  | 'tarikhPdP'
  | 'masaPdP'
  | 'bilanganMurid'
  | 'tajuk'
  | 'standardKandungan'
  | 'standardPembelajaran'
  | 'nilaiTambah'
  | 'fokusTambahan'
  | 'modRefleksi'
  | 'inklusifMbpk';

export interface RphGenerationInput {
  promptBebas?: string;
  promptBebasAktif?: boolean;
  modPromptBebas?: 'gabung' | 'sahaja';
  aliran: CurriculumStream;
  mataPelajaran: string;
  tahunTingkatan: string;
  tarikhPdP: string;
  masaPdP: string;
  tempohMinit: number;
  bilanganMurid: string;
  tajuk: string;
  standardKandungan: string;
  standardPembelajaran: string;
  nilaiTambah: string;
  modNilaiTambah: 'auto' | 'manual';
  fokusTambahan: string;
  modFokusTambahan: 'auto' | 'manual';
  modRefleksi?: 'auto' | 'kosong';
  inklusifMbpk: boolean;
  temaWarna: SubjectThemeId;
  gayaPromptId: RphDesignPromptId;
  gayaPromptTeks: string;
  lockedFields?: Partial<Record<LockableInputField, boolean>>;
}

export interface AuditIssue {
  id: string;
  tahap: 'ok' | 'amaran' | 'ralat';
  kategori: string;
  mesej: string;
  cadangan?: string;
  bolehBaikiAutomatik?: boolean;
}

export interface AuditReport {
  skorKetekalan: number;
  jumlahMinitLangkah: number;
  isu: AuditIssue[];
}

export type EditableSectionId =
  | 'maklumat'
  | 'objektif'
  | 'kriteria'
  | 'bbm'
  | 'elemen'
  | 'penilaian'
  | 'langkah'
  | 'pemulihan'
  | 'keselamatan'
  | 'refleksi';
