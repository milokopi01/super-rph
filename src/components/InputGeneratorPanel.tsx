import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  DSKP_PRESETS,
  POSTER_THEMES,
  RPH_DESIGN_PROMPTS,
  STREAM_OPTIONS,
  SUBJECT_SUGGESTIONS,
} from '../data/presets';
import {
  AuditReport,
  BuiltinIllustrationKey,
  EditableSectionId,
  LockableInputField,
  RphDesignPromptId,
  RphDocument,
  RphGenerationInput,
  StepIllustration,
  SubjectThemeId,
} from '../types/rph';
import { BUILTIN_ILLUSTRATION_LABELS } from './SubjectIllustrations';
import { generateIllustration } from '../utils/groqClient';

export type StudioTab = 'jana' | 'sunting' | 'audit';

interface InputGeneratorPanelProps {
  activeTab: StudioTab;
  setActiveTab: (tab: StudioTab) => void;
  rph: RphDocument;
  onUpdateRph: (updater: (prev: RphDocument) => RphDocument) => void;
  activeSection: EditableSectionId;
  setActiveSection: (section: EditableSectionId) => void;
  activeStepIndex: number;
  setActiveStepIndex: (idx: number) => void;
  onGenerateRph: (input: RphGenerationInput) => Promise<void>;
  isGenerating: boolean;
  generationStatus?: string;
  generationError: string | null;
  auditReport: AuditReport;
  onAutoFixMinutes: () => void;
  lockedFields: Partial<Record<LockableInputField, boolean>>;
  setLockedFields: React.Dispatch<
    React.SetStateAction<Partial<Record<LockableInputField, boolean>>>
  >;
}

const SECTION_LABELS: { id: EditableSectionId; label: string }[] = [
  { id: 'maklumat', label: 'Maklumat & Hero' },
  { id: 'objektif', label: 'Objektif' },
  { id: 'kriteria', label: 'Kriteria' },
  { id: 'bbm', label: 'BBM' },
  { id: 'elemen', label: 'Elemen' },
  { id: 'penilaian', label: 'Penilaian' },
  { id: 'langkah', label: 'Langkah PdP' },
  { id: 'pemulihan', label: 'Pemulihan' },
  { id: 'keselamatan', label: 'Keselamatan' },
  { id: 'refleksi', label: 'Refleksi' },
];

const FORM_STORAGE_KEY = 'rph_studio_generator_form_v1';

export const InputGeneratorPanel: React.FC<InputGeneratorPanelProps> = ({
  activeTab,
  setActiveTab,
  rph,
  onUpdateRph,
  activeSection,
  setActiveSection,
  activeStepIndex,
  setActiveStepIndex,
  onGenerateRph,
  isGenerating,
  generationStatus,
  generationError,
  auditReport,
  onAutoFixMinutes,
  lockedFields,
  setLockedFields,
}) => {

  const [formInput, setFormInput] = useState<RphGenerationInput>(() => {
    const fallback: RphGenerationInput = {
      promptBebas: '',
      promptBebasAktif: true,
      modPromptBebas: 'gabung',
      aliran: rph.aliran,
      mataPelajaran: rph.mataPelajaran,
      tahunTingkatan: rph.tahunTingkatan,
      tarikhPdP: rph.tarikhPdP,
      masaPdP: rph.masaPdP,
      tempohMinit: rph.tempohMinit,
      bilanganMurid: rph.bilanganMurid,
      tajuk: rph.tajuk,
      standardKandungan: rph.standardKandungan,
      standardPembelajaran: rph.standardPembelajaran,
      nilaiTambah: rph.nilaiTambah,
      modNilaiTambah: 'auto',
      fokusTambahan: '',
      modFokusTambahan: 'auto',
      modRefleksi: 'kosong',
      inklusifMbpk: rph.aliran === 'KSSRPK' || rph.aliran === 'KSSMPK',
      temaWarna: rph.temaWarna,
      gayaPromptId: 'infografik-ceria',
      gayaPromptTeks: RPH_DESIGN_PROMPTS[0].promptArahan,
    };
    try {
      const raw = localStorage.getItem(FORM_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return { ...fallback, ...parsed };
        }
      }
    } catch {
      // ignore
    }
    return fallback;
  });

  useEffect(() => {
    try {
      localStorage.setItem(FORM_STORAGE_KEY, JSON.stringify(formInput));
    } catch {
      // ignore
    }
  }, [formInput]);

  const isLocked = (key: LockableInputField) => Boolean(lockedFields[key]);
  const toggleLock = (key: LockableInputField) => {
    setLockedFields((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };
  const lockedCount = Object.values(lockedFields).filter(Boolean).length;

  const isPromptBoxEnabled = formInput.promptBebasAktif !== false;
  const hasPromptBebas = isPromptBoxEnabled && Boolean(formInput.promptBebas?.trim());
  const ignoreLowerForm = isPromptBoxEnabled && formInput.modPromptBebas === 'sahaja';
  const skipLowerRequired = hasPromptBebas || ignoreLowerForm;

  const [illustLoadingSlot, setIllustLoadingSlot] = useState<string | null>(null);
  const [illustError, setIllustError] = useState<string | null>(null);

  const handleApplyPreset = (presetInput: RphGenerationInput) => {
    setFormInput((prev) => ({
      promptBebas: isLocked('promptBebas') ? prev.promptBebas : '',
      promptBebasAktif: isLocked('promptBebas') ? prev.promptBebasAktif : true,
      modPromptBebas: isLocked('promptBebas') ? prev.modPromptBebas : 'gabung',
      aliran: isLocked('aliran') ? prev.aliran : presetInput.aliran,
      temaWarna: isLocked('temaWarna') ? prev.temaWarna : presetInput.temaWarna,
      gayaPromptId: isLocked('gayaPrompt') ? prev.gayaPromptId : presetInput.gayaPromptId,
      gayaPromptTeks: isLocked('gayaPrompt') ? prev.gayaPromptTeks : presetInput.gayaPromptTeks,
      mataPelajaran: isLocked('mataPelajaran') ? prev.mataPelajaran : presetInput.mataPelajaran,
      tahunTingkatan: isLocked('tahunTingkatan') ? prev.tahunTingkatan : presetInput.tahunTingkatan,
      tarikhPdP: isLocked('tarikhPdP') ? prev.tarikhPdP : presetInput.tarikhPdP,
      masaPdP: isLocked('masaPdP') ? prev.masaPdP : presetInput.masaPdP,
      tempohMinit: isLocked('tempohMinit') ? prev.tempohMinit : presetInput.tempohMinit,
      bilanganMurid: isLocked('bilanganMurid') ? prev.bilanganMurid : presetInput.bilanganMurid,
      tajuk: isLocked('tajuk') ? prev.tajuk : presetInput.tajuk,
      standardKandungan: isLocked('standardKandungan')
        ? prev.standardKandungan
        : presetInput.standardKandungan,
      standardPembelajaran: isLocked('standardPembelajaran')
        ? prev.standardPembelajaran
        : presetInput.standardPembelajaran,
      nilaiTambah: isLocked('nilaiTambah') ? prev.nilaiTambah : presetInput.nilaiTambah,
      modNilaiTambah: isLocked('nilaiTambah') ? prev.modNilaiTambah : presetInput.modNilaiTambah,
      fokusTambahan: isLocked('fokusTambahan') ? prev.fokusTambahan : presetInput.fokusTambahan,
      modFokusTambahan: isLocked('fokusTambahan')
        ? prev.modFokusTambahan
        : presetInput.modFokusTambahan,
      modRefleksi: isLocked('modRefleksi') ? prev.modRefleksi : (prev.modRefleksi || 'kosong'),
      inklusifMbpk: isLocked('inklusifMbpk') ? prev.inklusifMbpk : presetInput.inklusifMbpk,
    }));
  };

  const handleClearUnlocked = () => {
    setFormInput((prev) => ({
      ...prev,
      promptBebas: isLocked('promptBebas') ? prev.promptBebas : '',
      mataPelajaran: isLocked('mataPelajaran') ? prev.mataPelajaran : '',
      tahunTingkatan: isLocked('tahunTingkatan') ? prev.tahunTingkatan : '',
      tarikhPdP: isLocked('tarikhPdP') ? prev.tarikhPdP : '',
      masaPdP: isLocked('masaPdP') ? prev.masaPdP : '',
      bilanganMurid: isLocked('bilanganMurid') ? prev.bilanganMurid : '',
      tajuk: isLocked('tajuk') ? prev.tajuk : '',
      standardKandungan: isLocked('standardKandungan') ? prev.standardKandungan : '',
      standardPembelajaran: isLocked('standardPembelajaran') ? prev.standardPembelajaran : '',
      nilaiTambah: isLocked('nilaiTambah') ? prev.nilaiTambah : '',
      modNilaiTambah: isLocked('nilaiTambah') ? prev.modNilaiTambah : 'auto',
      fokusTambahan: isLocked('fokusTambahan') ? prev.fokusTambahan : '',
      modFokusTambahan: isLocked('fokusTambahan') ? prev.modFokusTambahan : 'auto',
      modRefleksi: isLocked('modRefleksi') ? prev.modRefleksi : 'kosong',
      inklusifMbpk: isLocked('inklusifMbpk') ? prev.inklusifMbpk : false,
    }));
  };

  const handleUnlockAll = () => {
    setLockedFields({});
  };

  const fieldInputStyle = (key: LockableInputField) =>
    isLocked(key)
      ? 'border-amber-300 bg-amber-50/50 text-slate-700 cursor-not-allowed'
      : 'border-slate-300 bg-white text-slate-900';

  const lowerDimClass = (key: LockableInputField) =>
    ignoreLowerForm && !isLocked(key)
      ? 'opacity-45 pointer-events-none select-none transition-opacity'
      : 'transition-opacity';

  const handleSubmitGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    await onGenerateRph({
      ...formInput,
      lockedFields,
    });
  };

  const handleGenerateAiSvg = async (slot: 'hero' | number, aktivitiText: string) => {
    const slotKey = slot === 'hero' ? 'hero' : `step-${slot}`;
    setIllustLoadingSlot(slotKey);
    setIllustError(null);
    try {
      // GitHub Pages: ilustrasi SVG dijana terus dari pelayar melalui Groq.
      const svg = await generateIllustration({
        subjek: rph.mataPelajaran,
        tajuk: rph.tajuk,
        aktiviti: aktivitiText,
        aliran: rph.aliran,
      });
      onUpdateRph((prev) => {
        if (slot === 'hero') {
          return {
            ...prev,
            ilustrasiHero: {
              ...prev.ilustrasiHero,
              mode: 'ai-svg',
              customSvg: svg,
            },
          };
        }
        return {
          ...prev,
          langkahPdP: prev.langkahPdP.map((s, idx) =>
            idx === slot
              ? {
                  ...s,
                  ilustrasi: {
                    ...s.ilustrasi,
                    mode: 'ai-svg',
                    customSvg: svg,
                  },
                }
              : s
          ),
        };
      });
    } catch (err: any) {
      setIllustError(err?.message || 'Ralat semasa menjana ilustrasi.');
    } finally {
      setIllustLoadingSlot(null);
    }
  };

  const handleUploadImage = (slot: 'hero' | number, file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      onUpdateRph((prev) => {
        if (slot === 'hero') {
          return {
            ...prev,
            ilustrasiHero: { ...prev.ilustrasiHero, mode: 'upload', uploadedDataUrl: dataUrl },
          };
        }
        return {
          ...prev,
          langkahPdP: prev.langkahPdP.map((s, idx) =>
            idx === slot
              ? { ...s, ilustrasi: { ...s.ilustrasi, mode: 'upload', uploadedDataUrl: dataUrl } }
              : s
          ),
        };
      });
    };
    reader.readAsDataURL(file);
  };

  const renderIllustrationControls = (
    slot: 'hero' | number,
    illustration: StepIllustration,
    contextPrompt: string
  ) => {
    const slotKey = slot === 'hero' ? 'hero' : `step-${slot}`;
    const isLoading = illustLoadingSlot === slotKey;
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-800">Ilustrasi Visual</span>
          <span className="text-[11px] text-slate-500">
            {illustration.mode === 'ai-svg'
              ? 'Vektor AI'
              : illustration.mode === 'upload'
                ? 'Gambar Muat Naik'
                : 'Templat SVG'}
          </span>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Pilih Ikon Subjek Terbina
          </label>
          <select
            value={illustration.builtinKey}
            onChange={(e) => {
              const key = e.target.value as BuiltinIllustrationKey;
              onUpdateRph((prev) => {
                if (slot === 'hero') {
                  return {
                    ...prev,
                    ilustrasiHero: { ...prev.ilustrasiHero, mode: 'builtin', builtinKey: key },
                  };
                }
                return {
                  ...prev,
                  langkahPdP: prev.langkahPdP.map((s, idx) =>
                    idx === slot
                      ? { ...s, ilustrasi: { ...s.ilustrasi, mode: 'builtin', builtinKey: key } }
                      : s
                  ),
                };
              });
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            {BUILTIN_ILLUSTRATION_LABELS.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => handleGenerateAiSvg(slot, contextPrompt)}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-2.5 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            {isLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>{isLoading ? 'Menjana...' : 'Jana SVG AI'}</span>
          </button>

          <label className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap">
            <Upload className="w-3.5 h-3.5" />
            <span>Muat Naik</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleUploadImage(slot, e.target.files?.[0])}
            />
          </label>
        </div>

        {illustError && (
          <p className="text-[11px] text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">
            {illustError}
          </p>
        )}
      </div>
    );
  };

  return (
    <aside className="w-full lg:w-[400px] xl:w-[420px] shrink-0 bg-white border-r border-slate-200 flex flex-col h-full no-print">
      {/* Segmented Control Tabs */}
      <div className="p-3 border-b border-slate-200">
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('jana')}
            className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'jana'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Jana DSKP
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('sunting')}
            className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'sunting'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sunting Poster
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
              activeTab === 'audit'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>Audit</span>
            <span
              className={`font-mono text-[11px] tabular-nums font-bold ${
                auditReport.skorKetekalan >= 90
                  ? 'text-emerald-600'
                  : auditReport.skorKetekalan >= 75
                    ? 'text-amber-600'
                    : 'text-rose-600'
              }`}
            >
              {auditReport.skorKetekalan}%
            </span>
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeTab === 'jana' && (
          <form onSubmit={handleSubmitGenerate} className="space-y-4">
            {/* Pratetap Pantas */}
            <div>
              <div className="text-xs font-semibold text-slate-700 mb-1.5">
                Contoh DSKP Pantas
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DSKP_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyPreset(preset.input)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-sky-50 hover:border-sky-300 hover:text-sky-800 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Bar Status Kunci & Kawalan Borang */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                {lockedCount > 0 ? (
                  <>
                    <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span className="text-amber-800">{lockedCount} perkara dikunci (kekal)</span>
                  </>
                ) : (
                  <>
                    <Unlock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="text-slate-600">Klik ikon kunci untuk kekalkan maklumat</span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2">
                {lockedCount > 0 && (
                  <button
                    type="button"
                    onClick={handleUnlockAll}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 hover:underline cursor-pointer"
                  >
                    <Unlock className="w-3 h-3" />
                    <span>Buka Semua</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleClearUnlocked}
                  title="Kosongkan perkara yang tidak dikunci sahaja"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-rose-700 hover:underline cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Kosongkan Bebas</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between gap-1 mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Aliran Kurikulum
                  </label>
                  <FieldLockButton
                    locked={isLocked('aliran')}
                    onToggle={() => toggleLock('aliran')}
                    compact
                  />
                </div>
                <select
                  value={formInput.aliran}
                  disabled={isLocked('aliran')}
                  onChange={(e) => {
                    if (isLocked('aliran')) return;
                    const nextAliran = e.target.value as RphGenerationInput['aliran'];
                    setFormInput((prev) => ({
                      ...prev,
                      aliran: nextAliran,
                      inklusifMbpk: isLocked('inklusifMbpk')
                        ? prev.inklusifMbpk
                        : nextAliran === 'KSSRPK' || nextAliran === 'KSSMPK',
                    }));
                  }}
                  className={`w-full rounded-lg border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 ${fieldInputStyle('aliran')}`}
                >
                  {STREAM_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between gap-1 mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Tema Warna Poster
                  </label>
                  <FieldLockButton
                    locked={isLocked('temaWarna')}
                    onToggle={() => toggleLock('temaWarna')}
                    compact
                  />
                </div>
                <select
                  value={formInput.temaWarna}
                  disabled={isLocked('temaWarna')}
                  onChange={(e) => {
                    if (isLocked('temaWarna')) return;
                    setFormInput((prev) => ({
                      ...prev,
                      temaWarna: e.target.value as SubjectThemeId,
                    }));
                  }}
                  className={`w-full rounded-lg border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 ${fieldInputStyle('temaWarna')}`}
                >
                  {Object.values(POSTER_THEMES).map((theme) => (
                    <option key={theme.id} value={theme.id}>
                      {theme.nama}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Dropdown Prompt Reka Bentuk & Gaya RPH */}
            <div
              className={`rounded-xl border p-3 space-y-2 ${
                isLocked('gayaPrompt')
                  ? 'border-amber-300 bg-amber-50/40'
                  : 'border-slate-200 bg-slate-50/80'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-slate-800">
                  Prompt Reka Bentuk & Gaya RPH
                </label>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-medium text-sky-700">
                    {RPH_DESIGN_PROMPTS.length - 1} templat + tersuai
                  </span>
                  <FieldLockButton
                    locked={isLocked('gayaPrompt')}
                    onToggle={() => toggleLock('gayaPrompt')}
                    compact
                  />
                </div>
              </div>
              <select
                value={formInput.gayaPromptId}
                disabled={isLocked('gayaPrompt')}
                onChange={(e) => {
                  if (isLocked('gayaPrompt')) return;
                  const nextId = e.target.value as RphDesignPromptId;
                  const found = RPH_DESIGN_PROMPTS.find((p) => p.id === nextId);
                  if (!found) return;
                  setFormInput((prev) => ({
                    ...prev,
                    gayaPromptId: nextId,
                    gayaPromptTeks:
                      nextId === 'custom'
                        ? prev.gayaPromptTeks
                        : found.promptArahan,
                    temaWarna:
                      nextId === 'custom' || isLocked('temaWarna')
                        ? prev.temaWarna
                        : found.recommendedTheme,
                  }));
                }}
                className={`w-full rounded-lg border px-3 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-sky-500 ${fieldInputStyle('gayaPrompt')}`}
              >
                {RPH_DESIGN_PROMPTS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-600 leading-snug">
                {RPH_DESIGN_PROMPTS.find((p) => p.id === formInput.gayaPromptId)?.ringkasan}
              </p>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-medium text-slate-600">
                    Arahan Prompt (boleh diubah suai)
                  </span>
                  {formInput.gayaPromptId !== 'custom' && !isLocked('gayaPrompt') && (
                    <button
                      type="button"
                      onClick={() => {
                        const found = RPH_DESIGN_PROMPTS.find(
                          (p) => p.id === formInput.gayaPromptId
                        );
                        if (found) {
                          setFormInput((prev) => ({
                            ...prev,
                            gayaPromptTeks: found.promptArahan,
                          }));
                        }
                      }}
                      className="text-[11px] font-medium text-sky-700 hover:underline cursor-pointer"
                    >
                      Set semula asal
                    </button>
                  )}
                </div>
                <textarea
                  rows={3}
                  readOnly={isLocked('gayaPrompt')}
                  value={formInput.gayaPromptTeks}
                  onChange={(e) =>
                    setFormInput((prev) => ({
                      ...prev,
                      gayaPromptTeks: e.target.value,
                    }))
                  }
                  placeholder="Tulis arahan reka bentuk & gaya RPH anda di sini (cth: gunakan pendekatan peta i-THINK, aktiviti stesen, dan nada santai)..."
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-[11px] leading-relaxed focus:outline-none focus:ring-2 focus:ring-sky-500 ${fieldInputStyle('gayaPrompt')}`}
                />
              </div>
            </div>

            {/* Kotak Prompt Bebas / Draf Idea (Pilihan) */}
            <div
              className={`rounded-xl border p-3 space-y-2.5 transition-colors ${
                isLocked('promptBebas')
                  ? 'border-amber-300 bg-amber-50/40'
                  : isPromptBoxEnabled
                    ? 'border-sky-200 bg-sky-50/50'
                    : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-slate-800">
                  Prompt Bebas / Draf Idea{' '}
                  <span className="font-normal text-slate-500">(Pilihan)</span>
                </label>
                <div className="flex items-center gap-1.5 shrink-0">
                  {isPromptBoxEnabled &&
                    Boolean(formInput.promptBebas?.trim()) &&
                    !isLocked('promptBebas') && (
                      <button
                        type="button"
                        onClick={() => setFormInput((prev) => ({ ...prev, promptBebas: '' }))}
                        className="text-[11px] font-medium text-sky-700 hover:underline cursor-pointer"
                      >
                        Kosongkan
                      </button>
                    )}
                  <FieldLockButton
                    locked={isLocked('promptBebas')}
                    onToggle={() => toggleLock('promptBebas')}
                    compact
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setFormInput((prev) => ({
                        ...prev,
                        promptBebasAktif: prev.promptBebasAktif === false ? true : false,
                      }))
                    }
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                      isPromptBoxEnabled
                        ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                        : 'bg-slate-200 text-slate-700 border-slate-300 hover:bg-slate-300'
                    }`}
                  >
                    {isPromptBoxEnabled ? 'Aktif' : 'Dimatikan'}
                  </button>
                </div>
              </div>

              {isPromptBoxEnabled ? (
                <>
                  <textarea
                    rows={4}
                    readOnly={isLocked('promptBebas')}
                    required={ignoreLowerForm}
                    value={formInput.promptBebas ?? ''}
                    onChange={(e) =>
                      setFormInput((prev) => ({ ...prev, promptBebas: e.target.value }))
                    }
                    placeholder="Tulis secara bebas/campuran di sini (cth: Sains Tahun 4 fotosintesis, nak mula dengan eksperimen daun berbalut plastik, kemudian gallery walk kumpulan...) ATAU tulis draf cadangan aktiviti sahaja."
                    className={`w-full rounded-lg border px-3 py-2 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-sky-500 ${
                      isLocked('promptBebas')
                        ? 'border-amber-300 bg-amber-50/50 text-slate-700 cursor-not-allowed'
                        : 'border-sky-200 bg-white text-slate-900'
                    }`}
                  />

                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold text-slate-700">
                      Cara AI guna maklumat:
                    </div>
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-white border border-sky-200">
                      <button
                        type="button"
                        onClick={() =>
                          setFormInput((prev) => ({ ...prev, modPromptBebas: 'gabung' }))
                        }
                        className={`px-2 py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer text-center ${
                          !ignoreLowerForm
                            ? 'bg-sky-600 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                        }`}
                      >
                        Gabung Atas &amp; Bawah
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setFormInput((prev) => ({ ...prev, modPromptBebas: 'sahaja' }))
                        }
                        className={`px-2 py-1.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer text-center ${
                          ignoreLowerForm
                            ? 'bg-amber-600 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                        }`}
                      >
                        Abaikan Borang Bawah
                      </button>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-600 leading-snug">
                    {ignoreLowerForm
                      ? 'AI akan jana RPH 100% daripada kotak Prompt ini sahaja dan mengabaikan medan borang yang tidak dikunci di bawah.'
                      : 'AI akan menggabungkan nota di atas bersama maklumat borang di bawah (perkara yang dikunci tetap dikekalkan).'}
                  </p>
                </>
              ) : (
                <p className="text-[11px] text-slate-500 leading-snug">
                  Kotak Prompt Bebas dimatikan buat sementara. Klik <span className="font-semibold text-slate-700">Dimatikan</span> untuk mengaktifkannya semula tanpa memadam draf anda.
                </p>
              )}
            </div>

            {ignoreLowerForm && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900">
                Mod <span className="font-bold">Abaikan Borang Bawah</span> aktif — medan tidak dikunci digelapkan, manakala perkara yang <span className="font-bold">Dikunci</span> tetap dikekalkan.
              </div>
            )}

            <div className="space-y-4">
              <div className={lowerDimClass('mataPelajaran')}>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Mata Pelajaran{!skipLowerRequired && <span className="text-rose-600"> *</span>}
                  </label>
                  <FieldLockButton
                    locked={isLocked('mataPelajaran')}
                    onToggle={() => toggleLock('mataPelajaran')}
                  />
                </div>
                <input
                  type="text"
                  readOnly={isLocked('mataPelajaran')}
                  required={!skipLowerRequired}
                  list="subject-suggestions"
                  value={formInput.mataPelajaran}
                  onChange={(e) =>
                    setFormInput((prev) => ({ ...prev, mataPelajaran: e.target.value }))
                  }
                  placeholder="Contoh: Sains, Matematik, Sejarah, Bahasa Melayu..."
                  className={`w-full rounded-lg border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 ${fieldInputStyle('mataPelajaran')}`}
                />
                <datalist id="subject-suggestions">
                  {SUBJECT_SUGGESTIONS[formInput.aliran].map((subj) => (
                    <option key={subj} value={subj} />
                  ))}
                </datalist>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className={lowerDimClass('tahunTingkatan')}>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Tahun / Tingkatan
                    </label>
                    <FieldLockButton
                      locked={isLocked('tahunTingkatan')}
                      onToggle={() => toggleLock('tahunTingkatan')}
                      compact
                    />
                  </div>
                  <input
                    type="text"
                    readOnly={isLocked('tahunTingkatan')}
                    value={formInput.tahunTingkatan}
                    onChange={(e) =>
                      setFormInput((prev) => ({ ...prev, tahunTingkatan: e.target.value }))
                    }
                    placeholder="cth: Tahun 4 / Tingkatan 2"
                    className={`w-full rounded-lg border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 ${fieldInputStyle('tahunTingkatan')}`}
                  />
                </div>

                <div className={lowerDimClass('tempohMinit')}>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Tempoh (Minit)
                    </label>
                    <FieldLockButton
                      locked={isLocked('tempohMinit')}
                      onToggle={() => toggleLock('tempohMinit')}
                      compact
                    />
                  </div>
                  <select
                    value={formInput.tempohMinit}
                    disabled={isLocked('tempohMinit')}
                    onChange={(e) => {
                      if (isLocked('tempohMinit')) return;
                      setFormInput((prev) => ({ ...prev, tempohMinit: Number(e.target.value) }));
                    }}
                    className={`w-full rounded-lg border px-3 py-2 text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500 ${fieldInputStyle('tempohMinit')}`}
                  >
                    <option value={30}>30 minit</option>
                    <option value={40}>40 minit</option>
                    <option value={60}>60 minit</option>
                    <option value={90}>90 minit</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className={lowerDimClass('tarikhPdP')}>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <label className="block text-[11px] font-semibold text-slate-700">
                      Tarikh
                    </label>
                    <FieldLockButton
                      locked={isLocked('tarikhPdP')}
                      onToggle={() => toggleLock('tarikhPdP')}
                      compact
                    />
                  </div>
                  <input
                    type="text"
                    readOnly={isLocked('tarikhPdP')}
                    value={formInput.tarikhPdP}
                    onChange={(e) =>
                      setFormInput((prev) => ({ ...prev, tarikhPdP: e.target.value }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500 ${fieldInputStyle('tarikhPdP')}`}
                  />
                </div>
                <div className={lowerDimClass('masaPdP')}>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <label className="block text-[11px] font-semibold text-slate-700">
                      Masa
                    </label>
                    <FieldLockButton
                      locked={isLocked('masaPdP')}
                      onToggle={() => toggleLock('masaPdP')}
                      compact
                    />
                  </div>
                  <input
                    type="text"
                    readOnly={isLocked('masaPdP')}
                    value={formInput.masaPdP}
                    onChange={(e) =>
                      setFormInput((prev) => ({ ...prev, masaPdP: e.target.value }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500 ${fieldInputStyle('masaPdP')}`}
                  />
                </div>
                <div className={lowerDimClass('bilanganMurid')}>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <label className="block text-[11px] font-semibold text-slate-700">
                      Bil. Murid
                    </label>
                    <FieldLockButton
                      locked={isLocked('bilanganMurid')}
                      onToggle={() => toggleLock('bilanganMurid')}
                      compact
                    />
                  </div>
                  <input
                    type="text"
                    readOnly={isLocked('bilanganMurid')}
                    value={formInput.bilanganMurid}
                    onChange={(e) =>
                      setFormInput((prev) => ({ ...prev, bilanganMurid: e.target.value }))
                    }
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500 ${fieldInputStyle('bilanganMurid')}`}
                  />
                </div>
              </div>

              <div className={lowerDimClass('tajuk')}>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Tajuk / Topik Pelajaran
                  </label>
                  <FieldLockButton
                    locked={isLocked('tajuk')}
                    onToggle={() => toggleLock('tajuk')}
                  />
                </div>
                <input
                  type="text"
                  readOnly={isLocked('tajuk')}
                  value={formInput.tajuk}
                  onChange={(e) => setFormInput((prev) => ({ ...prev, tajuk: e.target.value }))}
                  placeholder="Contoh: Proses Fotosintesis Tumbuhan"
                  className={`w-full rounded-lg border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 ${fieldInputStyle('tajuk')}`}
                />
              </div>

              <div className={lowerDimClass('standardKandungan')}>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Standard Kandungan (DSKP)
                  </label>
                  <FieldLockButton
                    locked={isLocked('standardKandungan')}
                    onToggle={() => toggleLock('standardKandungan')}
                  />
                </div>
                <textarea
                  rows={2}
                  readOnly={isLocked('standardKandungan')}
                  value={formInput.standardKandungan}
                  onChange={(e) =>
                    setFormInput((prev) => ({ ...prev, standardKandungan: e.target.value }))
                  }
                  placeholder="Tampal kod & pernyataan Standard Kandungan..."
                  className={`w-full rounded-lg border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 ${fieldInputStyle('standardKandungan')}`}
                />
              </div>

              <div className={lowerDimClass('standardPembelajaran')}>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Standard Pembelajaran (DSKP){' '}
                    {!skipLowerRequired ? (
                      <span className="text-rose-600">*</span>
                    ) : (
                      <span className="font-normal text-slate-500">(Pilihan)</span>
                    )}
                  </label>
                  <FieldLockButton
                    locked={isLocked('standardPembelajaran')}
                    onToggle={() => toggleLock('standardPembelajaran')}
                  />
                </div>
                <textarea
                  readOnly={isLocked('standardPembelajaran')}
                  required={!skipLowerRequired}
                  rows={3}
                  value={formInput.standardPembelajaran}
                  onChange={(e) =>
                    setFormInput((prev) => ({ ...prev, standardPembelajaran: e.target.value }))
                  }
                  placeholder="Tampal kod & pernyataan Standard Pembelajaran..."
                  className={`w-full rounded-lg border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 ${fieldInputStyle('standardPembelajaran')}`}
                />
              </div>

              <div className={`space-y-1.5 ${lowerDimClass('nilaiTambah')}`}>
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Nilai Tambah / Fokus Merentas Kurikulum
                  </label>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <FieldLockButton
                      locked={isLocked('nilaiTambah')}
                      onToggle={() => toggleLock('nilaiTambah')}
                      compact
                    />
                    <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                      <button
                        type="button"
                        disabled={isLocked('nilaiTambah')}
                        onClick={() => {
                          if (isLocked('nilaiTambah')) return;
                          setFormInput((prev) => ({ ...prev, modNilaiTambah: 'auto' }));
                        }}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed ${
                          formInput.modNilaiTambah === 'auto'
                            ? 'bg-white text-sky-700 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Auto AI
                      </button>
                      <button
                        type="button"
                        disabled={isLocked('nilaiTambah')}
                        onClick={() => {
                          if (isLocked('nilaiTambah')) return;
                          setFormInput((prev) => ({ ...prev, modNilaiTambah: 'manual' }));
                        }}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed ${
                          formInput.modNilaiTambah === 'manual'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Tulis Sendiri
                      </button>
                    </div>
                  </div>
                </div>

                {formInput.modNilaiTambah === 'auto' ? (
                  <div
                    className={`rounded-lg border px-3 py-2 text-[11px] ${
                      isLocked('nilaiTambah')
                        ? 'border-amber-300 bg-amber-50/50 text-amber-900'
                        : 'border-sky-200 bg-sky-50/70 text-sky-900'
                    }`}
                  >
                    AI akan memilih Nilai Tambah / EMK paling sesuai secara automatik berdasarkan subjek dan DSKP anda.
                  </div>
                ) : (
                  <>
                    <input
                      type="text"
                      readOnly={isLocked('nilaiTambah')}
                      list="nilai-tambah-suggestions"
                      value={formInput.nilaiTambah}
                      onChange={(e) =>
                        setFormInput((prev) => ({ ...prev, nilaiTambah: e.target.value }))
                      }
                      placeholder="Contoh: PKJR, Kelestarian Alam, Literasi Kewangan, TMK"
                      className={`w-full rounded-lg border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 ${fieldInputStyle('nilaiTambah')}`}
                    />
                    <datalist id="nilai-tambah-suggestions">
                      <option value="Pendidikan Keselamatan Jalan Raya (PKJR)" />
                      <option value="Kelestarian Alam Sekitar" />
                      <option value="Literasi Kewangan" />
                      <option value="Sains dan Teknologi" />
                      <option value="Kreativiti dan Inovasi" />
                      <option value="Keusahawanan" />
                      <option value="Teknologi Maklumat dan Komunikasi (TMK)" />
                      <option value="Patriotisme dan Kewarganegaraan" />
                    </datalist>
                  </>
                )}
              </div>

              <div className={`space-y-1.5 ${lowerDimClass('fokusTambahan')}`}>
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Catatan / Fokus Aktiviti Khas
                  </label>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <FieldLockButton
                      locked={isLocked('fokusTambahan')}
                      onToggle={() => toggleLock('fokusTambahan')}
                      compact
                    />
                    <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                      <button
                        type="button"
                        disabled={isLocked('fokusTambahan')}
                        onClick={() => {
                          if (isLocked('fokusTambahan')) return;
                          setFormInput((prev) => ({ ...prev, modFokusTambahan: 'auto' }));
                        }}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed ${
                          formInput.modFokusTambahan === 'auto'
                            ? 'bg-white text-sky-700 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Auto AI
                      </button>
                      <button
                        type="button"
                        disabled={isLocked('fokusTambahan')}
                        onClick={() => {
                          if (isLocked('fokusTambahan')) return;
                          setFormInput((prev) => ({ ...prev, modFokusTambahan: 'manual' }));
                        }}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed ${
                          formInput.modFokusTambahan === 'manual'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Tulis Sendiri
                      </button>
                    </div>
                  </div>
                </div>

                {formInput.modFokusTambahan === 'auto' ? (
                  <div
                    className={`rounded-lg border px-3 py-2 text-[11px] ${
                      isLocked('fokusTambahan')
                        ? 'border-amber-300 bg-amber-50/50 text-amber-900'
                        : 'border-sky-200 bg-sky-50/70 text-sky-900'
                    }`}
                  >
                    AI akan merangka strategi aktiviti PAK21 terbaik (stesen, berpasangan, inkuiri atau permainan) mengikut tahap murid.
                  </div>
                ) : (
                  <textarea
                    rows={2}
                    readOnly={isLocked('fokusTambahan')}
                    value={formInput.fokusTambahan}
                    onChange={(e) =>
                      setFormInput((prev) => ({ ...prev, fokusTambahan: e.target.value }))
                    }
                    placeholder="cth: Gunakan kaedah stesen kumpulan atau lembaran bergambar..."
                    className={`w-full rounded-lg border px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 ${fieldInputStyle('fokusTambahan')}`}
                  />
                )}
              </div>

              <div className={`space-y-1.5 ${lowerDimClass('modRefleksi')}`}>
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Mod Refleksi Guru (Seksyen 9)
                  </label>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <FieldLockButton
                      locked={isLocked('modRefleksi')}
                      onToggle={() => toggleLock('modRefleksi')}
                      compact
                    />
                    <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                      <button
                        type="button"
                        disabled={isLocked('modRefleksi')}
                        onClick={() => {
                          if (isLocked('modRefleksi')) return;
                          setFormInput((prev) => ({ ...prev, modRefleksi: 'kosong' }));
                        }}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed ${
                          (formInput.modRefleksi ?? 'kosong') === 'kosong'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Refleksi Kosong
                      </button>
                      <button
                        type="button"
                        disabled={isLocked('modRefleksi')}
                        onClick={() => {
                          if (isLocked('modRefleksi')) return;
                          setFormInput((prev) => ({ ...prev, modRefleksi: 'auto' }));
                        }}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed ${
                          formInput.modRefleksi === 'auto'
                            ? 'bg-white text-sky-700 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Auto Refleksi
                      </button>
                    </div>
                  </div>
                </div>

                {formInput.modRefleksi === 'auto' ? (
                  <div
                    className={`rounded-lg border px-3 py-2 text-[11px] ${
                      isLocked('modRefleksi')
                        ? 'border-amber-300 bg-amber-50/50 text-amber-900'
                        : 'border-sky-200 bg-sky-50/70 text-sky-900'
                    }`}
                  >
                    AI akan menjana draf Kekuatan PdP, Masalah/Kekangan serta Cadangan Penambahbaikan secara automatik.
                  </div>
                ) : (
                  <div
                    className={`rounded-lg border px-3 py-2 text-[11px] ${
                      isLocked('modRefleksi')
                        ? 'border-amber-300 bg-amber-50/50 text-amber-900'
                        : 'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    Bahagian Refleksi Guru dibiarkan kosong bergaris untuk ditulis selepas PdP atau disunting terus pada poster.
                  </div>
                )}
              </div>

              <div
                className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${
                  isLocked('inklusifMbpk')
                    ? 'border-amber-300 bg-amber-50/50'
                    : 'border-slate-200 bg-slate-50'
                } ${lowerDimClass('inklusifMbpk')}`}
              >
                <label className="flex items-center gap-2.5 cursor-pointer flex-1">
                  <input
                    type="checkbox"
                    disabled={isLocked('inklusifMbpk')}
                    checked={formInput.inklusifMbpk}
                    onChange={(e) => {
                      if (isLocked('inklusifMbpk')) return;
                      setFormInput((prev) => ({ ...prev, inklusifMbpk: e.target.checked }));
                    }}
                    className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 disabled:opacity-60"
                  />
                  <span className="text-xs font-medium text-slate-700">
                    Sertakan penyesuaian Pendidikan Khas / Inklusif (MBPK)
                  </span>
                </label>
                <FieldLockButton
                  locked={isLocked('inklusifMbpk')}
                  onToggle={() => toggleLock('inklusifMbpk')}
                />
              </div>
            </div>

            {generationError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                {generationError}
              </div>
            )}

            <button
              type="submit"
              disabled={isGenerating}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span className="truncate">
                    {generationStatus || 'Menjana RPH Infografik...'}
                  </span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Jana RPH Infografik dengan AI</span>
                </>
              )}
            </button>
          </form>
        )}

        {activeTab === 'sunting' && (
          <div className="space-y-4">
            {/* Pemilih Seksyen */}
            <div>
              <div className="text-xs font-semibold text-slate-700 mb-1.5">
                Pilih Seksyen untuk Disunting (atau klik terus pada poster)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SECTION_LABELS.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveSection(sec.id)}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      activeSection === sec.id
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {sec.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Editor Seksyen Aktif */}
            {activeSection === 'maklumat' && (
              <div className="space-y-3">
                <InputField
                  label="Mata Pelajaran"
                  value={rph.mataPelajaran}
                  onChange={(v) => onUpdateRph((p) => ({ ...p, mataPelajaran: v }))}
                />
                <InputField
                  label="Tahun / Tingkatan"
                  value={rph.tahunTingkatan}
                  onChange={(v) => onUpdateRph((p) => ({ ...p, tahunTingkatan: v }))}
                />
                <div className="grid grid-cols-2 gap-2">
                  <InputField
                    label="Tarikh"
                    value={rph.tarikhPdP}
                    onChange={(v) => onUpdateRph((p) => ({ ...p, tarikhPdP: v }))}
                  />
                  <InputField
                    label="Masa"
                    value={rph.masaPdP}
                    onChange={(v) => onUpdateRph((p) => ({ ...p, masaPdP: v }))}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Tempoh (Minit)
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={180}
                      value={rph.tempohMinit}
                      onChange={(e) =>
                        onUpdateRph((p) => ({ ...p, tempohMinit: Number(e.target.value) || 30 }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs tabular-nums"
                    />
                  </div>
                  <InputField
                    label="Bilangan Murid"
                    value={rph.bilanganMurid}
                    onChange={(v) => onUpdateRph((p) => ({ ...p, bilanganMurid: v }))}
                  />
                </div>
                <InputField
                  label="Tajuk"
                  value={rph.tajuk}
                  onChange={(v) => onUpdateRph((p) => ({ ...p, tajuk: v }))}
                />
                <TextAreaField
                  label="Standard Kandungan"
                  value={rph.standardKandungan}
                  onChange={(v) => onUpdateRph((p) => ({ ...p, standardKandungan: v }))}
                />
                <TextAreaField
                  label="Standard Pembelajaran"
                  value={rph.standardPembelajaran}
                  onChange={(v) => onUpdateRph((p) => ({ ...p, standardPembelajaran: v }))}
                />
                <InputField
                  label={`${rph.domainLabel1}`}
                  value={rph.domainNilai1}
                  onChange={(v) => onUpdateRph((p) => ({ ...p, domainNilai1: v }))}
                />
                <InputField
                  label={`${rph.domainLabel2}`}
                  value={rph.domainNilai2}
                  onChange={(v) => onUpdateRph((p) => ({ ...p, domainNilai2: v }))}
                />
                <InputField
                  label={`${rph.domainLabel3}`}
                  value={rph.domainNilai3}
                  onChange={(v) => onUpdateRph((p) => ({ ...p, domainNilai3: v }))}
                />
                <InputField
                  label="Nilai Tambah"
                  value={rph.nilaiTambah}
                  onChange={(v) => onUpdateRph((p) => ({ ...p, nilaiTambah: v }))}
                />
                <InputField
                  label="Pembentukan Karakter"
                  value={rph.pembentukanKarakter}
                  onChange={(v) => onUpdateRph((p) => ({ ...p, pembentukanKarakter: v }))}
                />
                <InputField
                  label="Slogan Penjuru Atas"
                  value={rph.sloganHeader}
                  onChange={(v) => onUpdateRph((p) => ({ ...p, sloganHeader: v }))}
                />
                <InputField
                  label="Slogan Sepanduk Bawah"
                  value={rph.sloganFooter}
                  onChange={(v) => onUpdateRph((p) => ({ ...p, sloganFooter: v }))}
                />
                <InputField
                  label="Lencana Kanan Bawah"
                  value={rph.lencanaFooter}
                  onChange={(v) => onUpdateRph((p) => ({ ...p, lencanaFooter: v }))}
                />
                {renderIllustrationControls('hero', rph.ilustrasiHero, rph.tajuk)}
              </div>
            )}

            {activeSection === 'objektif' && (
              <ListEditor
                title="Objektif Pembelajaran"
                items={rph.objektifPembelajaran}
                onChange={(items) => onUpdateRph((p) => ({ ...p, objektifPembelajaran: items }))}
              />
            )}

            {activeSection === 'kriteria' && (
              <ListEditor
                title="Kriteria Kejayaan"
                items={rph.kriteriaKejayaan}
                onChange={(items) => onUpdateRph((p) => ({ ...p, kriteriaKejayaan: items }))}
              />
            )}

            {activeSection === 'bbm' && (
              <div className="space-y-4">
                <ListEditor
                  title="Senarai Bahan Bantu Mengajar (BBM)"
                  items={rph.bahanBantuMengajar}
                  onChange={(items) => onUpdateRph((p) => ({ ...p, bahanBantuMengajar: items }))}
                />
                <div className="space-y-2 border-t border-slate-200 pt-3">
                  <div className="text-xs font-semibold text-slate-800">4 Kad Ikon BBM</div>
                  {rph.kadBbmVisual.map((kad, idx) => (
                    <div key={idx} className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={kad.label}
                        onChange={(e) =>
                          onUpdateRph((p) => ({
                            ...p,
                            kadBbmVisual: p.kadBbmVisual.map((k, i) =>
                              i === idx ? { ...k, label: e.target.value.toUpperCase() } : k
                            ),
                          }))
                        }
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                      />
                      <select
                        value={kad.iconKey}
                        onChange={(e) =>
                          onUpdateRph((p) => ({
                            ...p,
                            kadBbmVisual: p.kadBbmVisual.map((k, i) =>
                              i === idx ? { ...k, iconKey: e.target.value as any } : k
                            ),
                          }))
                        }
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                      >
                        <option value="book">Buku</option>
                        <option value="ball">Bola</option>
                        <option value="cone">Kon / Sasaran</option>
                        <option value="card">Kad Gambar</option>
                        <option value="whistle">Wisel / Isyarat</option>
                        <option value="beaker">Radas Sains</option>
                        <option value="ruler">Pembaris / Geometri</option>
                        <option value="tablet">Peranti / Digital</option>
                        <option value="pencil">Alat Tulis</option>
                        <option value="chart">Carta / Graf</option>
                        <option value="blocks">Bongkah / Manipulatif</option>
                        <option value="speaker">Audio / Lisan</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeSection === 'elemen' && (
              <div className="space-y-3">
                <TextAreaField
                  label="Pendekatan"
                  value={rph.elemenPengajaran.pendekatan}
                  onChange={(v) =>
                    onUpdateRph((p) => ({
                      ...p,
                      elemenPengajaran: { ...p.elemenPengajaran, pendekatan: v },
                    }))
                  }
                />
                <TextAreaField
                  label="PAK21"
                  value={rph.elemenPengajaran.pak21}
                  onChange={(v) =>
                    onUpdateRph((p) => ({
                      ...p,
                      elemenPengajaran: { ...p.elemenPengajaran, pak21: v },
                    }))
                  }
                />
                <TextAreaField
                  label="EMK"
                  value={rph.elemenPengajaran.emk}
                  onChange={(v) =>
                    onUpdateRph((p) => ({
                      ...p,
                      elemenPengajaran: { ...p.elemenPengajaran, emk: v },
                    }))
                  }
                />
                <TextAreaField
                  label={rph.elemenPengajaran.kemahiranBerfikirLabel}
                  value={rph.elemenPengajaran.kemahiranBerfikir}
                  onChange={(v) =>
                    onUpdateRph((p) => ({
                      ...p,
                      elemenPengajaran: { ...p.elemenPengajaran, kemahiranBerfikir: v },
                    }))
                  }
                />
                <TextAreaField
                  label="Nilai Murni"
                  value={rph.elemenPengajaran.nilaiMurni}
                  onChange={(v) =>
                    onUpdateRph((p) => ({
                      ...p,
                      elemenPengajaran: { ...p.elemenPengajaran, nilaiMurni: v },
                    }))
                  }
                />
                <TextAreaField
                  label={rph.elemenPengajaran.elemenKhasLabel}
                  value={rph.elemenPengajaran.elemenKhas}
                  onChange={(v) =>
                    onUpdateRph((p) => ({
                      ...p,
                      elemenPengajaran: { ...p.elemenPengajaran, elemenKhas: v },
                    }))
                  }
                />
              </div>
            )}

            {activeSection === 'penilaian' && (
              <div className="space-y-3">
                <InputField
                  label="Kaedah Pentaksiran"
                  value={rph.penilaian.kaedah}
                  onChange={(v) =>
                    onUpdateRph((p) => ({ ...p, penilaian: { ...p.penilaian, kaedah: v } }))
                  }
                />
                <ListEditor
                  title="Aspek yang Dinilai"
                  items={rph.penilaian.aspekDinilai}
                  onChange={(items) =>
                    onUpdateRph((p) => ({ ...p, penilaian: { ...p.penilaian, aspekDinilai: items } }))
                  }
                />
                <InputField
                  label="Instrumen"
                  value={rph.penilaian.instrumen}
                  onChange={(v) =>
                    onUpdateRph((p) => ({ ...p, penilaian: { ...p.penilaian, instrumen: v } }))
                  }
                />
              </div>
            )}

            {activeSection === 'langkah' && rph.langkahPdP[activeStepIndex] && (
              <div className="space-y-3">
                <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl">
                  {rph.langkahPdP.map((st, idx) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setActiveStepIndex(idx)}
                      className={`py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                        activeStepIndex === idx
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Langkah {idx + 1}
                    </button>
                  ))}
                </div>

                {(() => {
                  const step = rph.langkahPdP[activeStepIndex];
                  const updateStep = (patch: Partial<typeof step>) => {
                    onUpdateRph((p) => ({
                      ...p,
                      langkahPdP: p.langkahPdP.map((s, idx) =>
                        idx === activeStepIndex ? { ...s, ...patch } : s
                      ),
                    }));
                  };
                  return (
                    <>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="col-span-2">
                          <InputField
                            label="Nama Fasa"
                            value={step.fasa}
                            onChange={(v) => updateStep({ fasa: v })}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Minit
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={120}
                            value={step.minit}
                            onChange={(e) =>
                              updateStep({ minit: Math.max(1, Number(e.target.value) || 1) })
                            }
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs tabular-nums"
                          />
                        </div>
                      </div>
                      <InputField
                        label="Tajuk Aktiviti"
                        value={step.tajukAktiviti}
                        onChange={(v) => updateStep({ tajukAktiviti: v })}
                      />
                      <ListEditor
                        title="Langkah Pelaksanaan"
                        items={step.langkah}
                        onChange={(items) => updateStep({ langkah: items })}
                      />
                      <InputField
                        label="Gelembung Dialog / Pesanan"
                        value={step.gelembungDialog}
                        onChange={(v) => updateStep({ gelembungDialog: v })}
                      />
                      {renderIllustrationControls(
                        activeStepIndex,
                        step.ilustrasi,
                        `${step.tajukAktiviti}: ${step.langkah.join(' ')}`
                      )}
                    </>
                  );
                })()}
              </div>
            )}

            {activeSection === 'pemulihan' && (
              <div className="space-y-4">
                <ListEditor
                  title="Strategi Pemulihan"
                  items={rph.pemulihan}
                  onChange={(items) => onUpdateRph((p) => ({ ...p, pemulihan: items }))}
                />
                <ListEditor
                  title="Strategi Pengayaan"
                  items={rph.pengayaan}
                  onChange={(items) => onUpdateRph((p) => ({ ...p, pengayaan: items }))}
                />
              </div>
            )}

            {activeSection === 'keselamatan' && (
              <div className="space-y-3">
                <InputField
                  label="Tajuk Seksyen"
                  value={rph.tajukKeselamatan}
                  onChange={(v) => onUpdateRph((p) => ({ ...p, tajukKeselamatan: v }))}
                />
                <ListEditor
                  title="Butiran Keselamatan / Pengurusan"
                  items={rph.keselamatan}
                  onChange={(items) => onUpdateRph((p) => ({ ...p, keselamatan: items }))}
                />
                <InputField
                  label="Lencana Keselamatan"
                  value={rph.lencanaKeselamatan}
                  onChange={(v) => onUpdateRph((p) => ({ ...p, lencanaKeselamatan: v }))}
                />
              </div>
            )}

            {activeSection === 'refleksi' && (
              <div className="space-y-3">
                <div
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                    isLocked('modRefleksi')
                      ? 'border-amber-300 bg-amber-50/50'
                      : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <span className="text-xs font-semibold text-slate-700">Mod Paparan Refleksi</span>
                  <div className="flex items-center gap-1.5">
                    <FieldLockButton
                      locked={isLocked('modRefleksi')}
                      onToggle={() => toggleLock('modRefleksi')}
                      compact
                    />
                    <button
                      type="button"
                      disabled={isLocked('modRefleksi')}
                      onClick={() => {
                        if (isLocked('modRefleksi')) return;
                        onUpdateRph((p) => ({
                          ...p,
                          modRefleksi: p.modRefleksi === 'kosong' ? 'draf' : 'kosong',
                        }));
                      }}
                      className="rounded-lg bg-white border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {rph.modRefleksi === 'kosong' ? 'Refleksi Kosong' : 'Auto Refleksi (Draf)'}
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <InputField
                    label="Hadir"
                    value={rph.refleksiGuru.bilanganHadir}
                    onChange={(v) =>
                      onUpdateRph((p) => ({
                        ...p,
                        refleksiGuru: { ...p.refleksiGuru, bilanganHadir: v },
                      }))
                    }
                  />
                  <InputField
                    label="Capai"
                    value={rph.refleksiGuru.capaiObjektif}
                    onChange={(v) =>
                      onUpdateRph((p) => ({
                        ...p,
                        refleksiGuru: { ...p.refleksiGuru, capaiObjektif: v },
                      }))
                    }
                  />
                  <InputField
                    label="Belum"
                    value={rph.refleksiGuru.belumCapai}
                    onChange={(v) =>
                      onUpdateRph((p) => ({
                        ...p,
                        refleksiGuru: { ...p.refleksiGuru, belumCapai: v },
                      }))
                    }
                  />
                </div>
                <TextAreaField
                  label="Kekuatan PdP"
                  value={rph.refleksiGuru.kekuatan}
                  onChange={(v) =>
                    onUpdateRph((p) => ({
                      ...p,
                      modRefleksi: 'draf',
                      refleksiGuru: { ...p.refleksiGuru, kekuatan: v },
                    }))
                  }
                />
                <TextAreaField
                  label="Masalah / Kekangan"
                  value={rph.refleksiGuru.kekangan}
                  onChange={(v) =>
                    onUpdateRph((p) => ({
                      ...p,
                      modRefleksi: 'draf',
                      refleksiGuru: { ...p.refleksiGuru, kekangan: v },
                    }))
                  }
                />
                <TextAreaField
                  label="Cadangan Penambahbaikan"
                  value={rph.refleksiGuru.cadanganPenambahbaikan}
                  onChange={(v) =>
                    onUpdateRph((p) => ({
                      ...p,
                      modRefleksi: 'draf',
                      refleksiGuru: { ...p.refleksiGuru, cadanganPenambahbaikan: v },
                    }))
                  }
                />
              </div>
            )}
          </div>
        )}

        {activeTab === 'audit' && (
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-slate-600">Skor Ketekalan RPH</div>
                <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums">
                  {auditReport.skorKetekalan}%
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-slate-500">Masa Langkah / Tempoh</div>
                <div className="font-mono text-sm font-bold text-slate-800 tabular-nums">
                  {auditReport.jumlahMinitLangkah} / {rph.tempohMinit} minit
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {auditReport.isu.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3 text-xs space-y-1.5 ${
                    item.tahap === 'ok'
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                      : item.tahap === 'amaran'
                        ? 'border-amber-200 bg-amber-50/80 text-amber-950'
                        : 'border-rose-200 bg-rose-50/80 text-rose-950'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold">
                    {item.tahap === 'ok' && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                    {item.tahap === 'amaran' && <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />}
                    {item.tahap === 'ralat' && <XCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                    <span>{item.kategori}</span>
                  </div>
                  <p className="leading-relaxed opacity-90">{item.mesej}</p>
                  {item.cadangan && (
                    <p className="text-[11px] font-medium opacity-80">Cadangan: {item.cadangan}</p>
                  )}
                  {item.bolehBaikiAutomatik && (
                    <button
                      type="button"
                      onClick={onAutoFixMinutes}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800 cursor-pointer"
                    >
                      <Wrench className="w-3 h-3" />
                      <span>Selaraskan Minit Automatik</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

const InputField: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
}> = ({ label, value, onChange }) => (
  <div>
    <label className="block text-xs font-semibold text-slate-700 mb-1">{label}</label>
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
    />
  </div>
);

const TextAreaField: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
}> = ({ label, value, onChange }) => (
  <div>
    <label className="block text-xs font-semibold text-slate-700 mb-1">{label}</label>
    <textarea
      rows={2}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
    />
  </div>
);

const ListEditor: React.FC<{
  title: string;
  items: string[];
  onChange: (items: string[]) => void;
}> = ({ title, items, onChange }) => (
  <div className="space-y-2">
    <div className="flex items-center justify-between">
      <label className="text-xs font-semibold text-slate-800">{title}</label>
      <button
        type="button"
        onClick={() => onChange([...items, 'Butiran baharu'])}
        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200 cursor-pointer"
      >
        <Plus className="w-3 h-3" />
        <span>Tambah</span>
      </button>
    </div>
    <div className="space-y-2">
      {items.map((item, idx) => (
        <div key={idx} className="flex items-start gap-1.5">
          <textarea
            rows={2}
            value={item}
            onChange={(e) =>
              onChange(items.map((val, i) => (i === idx ? e.target.value : val)))
            }
            className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <button
            type="button"
            title="Padam butiran"
            onClick={() => onChange(items.filter((_, i) => i !== idx))}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  </div>
);

const FieldLockButton: React.FC<{
  locked: boolean;
  onToggle: () => void;
  compact?: boolean;
}> = ({ locked, onToggle, compact = false }) => (
  <button
    type="button"
    onClick={onToggle}
    title={locked ? 'Dikunci (kekal) — klik untuk buka kunci' : 'Kunci perkara ini untuk dikekalkan'}
    aria-label={locked ? 'Buka kunci' : 'Kunci perkara ini'}
    className={`inline-flex items-center gap-1 rounded-md border transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
      compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
    } font-semibold ${
      locked
        ? 'border-amber-300 bg-amber-100 text-amber-800 hover:bg-amber-200'
        : 'border-slate-200 bg-white text-slate-400 hover:text-slate-700 hover:border-slate-300'
    }`}
  >
    {locked ? <Lock className="w-3 h-3 shrink-0" /> : <Unlock className="w-3 h-3 shrink-0" />}
    {!compact && <span>{locked ? 'Dikunci' : 'Kunci'}</span>}
  </button>
);
