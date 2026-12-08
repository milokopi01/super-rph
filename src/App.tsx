import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toCanvas } from 'html-to-image';
import {
  AlertCircle,
  Check,
  Download,
  FileText,
  Image as ImageIcon,
  Loader2,
  Lock,
  Pencil,
  Printer,
  Unlock,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { GuideModal } from './components/GuideModal';
import { InfographicPoster } from './components/InfographicPoster';
import { InputGeneratorPanel, StudioTab } from './components/InputGeneratorPanel';
import { LibraryDrawer } from './components/LibraryDrawer';
import { DEFAULT_RPH_SAMPLE, POSTER_THEMES, RPH_DESIGN_PROMPTS } from './data/presets';
import {
  EditableSectionId,
  LockableInputField,
  PosterLayoutStyle,
  RphDocument,
  RphGenerationInput,
  SubjectThemeId,
} from './types/rph';
import { generateEditableVectorPdf } from './utils/exportEditablePdf';
import { auditRph, autoFixMinutes } from './utils/rphAudit';
import { generateRph } from './utils/groqClient';

const STORAGE_LIST_KEY = 'rph_studio_saved_v1';
const STORAGE_ACTIVE_KEY = 'rph_studio_active_id_v1';
const LOCKS_STORAGE_KEY = 'rph_studio_locked_fields_v1';

function loadInitialSavedRphs(): RphDocument[] {
  try {
    const raw = localStorage.getItem(STORAGE_LIST_KEY);
    if (!raw) return [DEFAULT_RPH_SAMPLE];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // Fallback to default sample
  }
  return [DEFAULT_RPH_SAMPLE];
}

export default function App() {
  const [savedRphs, setSavedRphs] = useState<RphDocument[]>(loadInitialSavedRphs);
  const [activeRphId, setActiveRphId] = useState<string>(() => {
    try {
      const savedId = localStorage.getItem(STORAGE_ACTIVE_KEY);
      if (savedId) return savedId;
    } catch {
      // ignore
    }
    return DEFAULT_RPH_SAMPLE.id;
  });

  const activeRph = useMemo(() => {
    return savedRphs.find((r) => r.id === activeRphId) || savedRphs[0] || DEFAULT_RPH_SAMPLE;
  }, [savedRphs, activeRphId]);

  const [activeTab, setActiveTab] = useState<StudioTab>('jana');
  const [activeSection, setActiveSection] = useState<EditableSectionId>('maklumat');
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [zoom, setZoom] = useState<number>(0.85);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStatus, setGenerationStatus] = useState<string>('');
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportToast, setExportToast] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [inlineEditEnabled, setInlineEditEnabled] = useState(true);
  const [lockedFields, setLockedFields] = useState<Partial<Record<LockableInputField, boolean>>>(
    () => {
      try {
        const raw = localStorage.getItem(LOCKS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') return parsed;
        }
      } catch {
        // ignore
      }
      return {};
    }
  );

  const posterRef = useRef<HTMLDivElement | null>(null);

  // Persist to localStorage automatically
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LIST_KEY, JSON.stringify(savedRphs));
      localStorage.setItem(STORAGE_ACTIVE_KEY, activeRph.id);
    } catch {
      // Ignore quota errors silently
    }
  }, [savedRphs, activeRph.id]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCKS_STORAGE_KEY, JSON.stringify(lockedFields));
    } catch {
      // ignore
    }
  }, [lockedFields]);

  const auditReport = useMemo(() => auditRph(activeRph), [activeRph]);

  const updateActiveRph = (updater: (prev: RphDocument) => RphDocument) => {
    setSavedRphs((prevList) =>
      prevList.map((doc) =>
        doc.id === activeRph.id
          ? { ...updater(doc), kemasKiniTerakhir: new Date().toISOString() }
          : doc
      )
    );
  };

  const handleSelectSection = (section: EditableSectionId, stepIndex?: number) => {
    setActiveSection(section);
    if (typeof stepIndex === 'number') {
      setActiveStepIndex(stepIndex);
    }
    setActiveTab('sunting');
  };

  const handleGenerateRph = async (input: RphGenerationInput) => {
    setIsGenerating(true);
    setGenerationStatus('Menghubungi Groq AI...');
    setGenerationError(null);
    const matchedPrompt = RPH_DESIGN_PROMPTS.find((p) => p.id === input.gayaPromptId);
    try {
      // GitHub Pages: Groq dipanggil terus dari pelayar (src/utils/groqClient.ts),
      // tiada lagi /api/rph/generate atau pelayan Node.
      const newDoc: RphDocument = await generateRph(
        {
          ...input,
          gayaRekaan: matchedPrompt?.layoutStyle || 'poster-ceria',
          gayaPromptLabel: matchedPrompt?.label || 'Tersuai',
        },
        (msg) => setGenerationStatus(msg)
      );
      setSavedRphs((prev) => [newDoc, ...prev]);
      setActiveRphId(newDoc.id);
      setExportToast('RPH infografik baharu berjaya dijana dan disimpan.');
      setTimeout(() => setExportToast(null), 3200);
    } catch (err: any) {
      setGenerationError(err?.message || 'Berlaku ralat semasa berhubung dengan pelayan AI.');
    } finally {
      setIsGenerating(false);
      setGenerationStatus('');
    }
  };

  const handleDuplicateRph = (doc: RphDocument) => {
    const now = new Date().toISOString();
    const copy: RphDocument = {
      ...doc,
      id: `rph-${Date.now()}`,
      tajuk: `${doc.tajuk} (Salinan)`,
      tarikhCipta: now,
      kemasKiniTerakhir: now,
    };
    setSavedRphs((prev) => [copy, ...prev]);
    setActiveRphId(copy.id);
  };

  const handleDeleteRph = (id: string) => {
    setSavedRphs((prev) => {
      const next = prev.filter((d) => d.id !== id);
      if (id === activeRph.id && next.length > 0) {
        setActiveRphId(next[0].id);
      }
      return next.length > 0 ? next : [DEFAULT_RPH_SAMPLE];
    });
  };

  const handleImportRphs = (docs: RphDocument[]) => {
    if (docs.length === 0) return;
    setSavedRphs((prev) => {
      const existingIds = new Set(prev.map((p) => p.id));
      const merged = [...docs.filter((d) => !existingIds.has(d.id)), ...prev];
      return merged;
    });
    setExportToast(`${docs.length} rekod RPH berjaya diimport.`);
    setTimeout(() => setExportToast(null), 3000);
  };

  const triggerBlobDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener noreferrer';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  const flushActiveInlineEdit = async () => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );
  };

  const capturePosterCanvas = async (): Promise<HTMLCanvasElement> => {
    if (!posterRef.current) {
      throw new Error('Kanvas poster tidak ditemui.');
    }
    setExportError(null);
    await flushActiveInlineEdit();
    setIsExporting(true);
    // Tunggu 2 frame supaya transform zoom & highlight editor dibuang sebelum tangkapan
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );
    try {
      const target = posterRef.current;
      const baseOptions = {
        width: 920,
        height: 1301,
        skipFonts: true,
        cacheBust: false,
        backgroundColor: '#ffffff',
        style: {
          transform: 'none',
          margin: '0',
        },
      };
      try {
        return await toCanvas(target, { ...baseOptions, pixelRatio: 2 });
      } catch {
        return await toCanvas(target, { ...baseOptions, pixelRatio: 1.5 });
      }
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPng = async () => {
    try {
      const canvas = await capturePosterCanvas();
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png', 1)
      );
      if (!blob) {
        throw new Error('Gagal menjana fail gambar PNG.');
      }
      const safeName = activeRph.mataPelajaran.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      triggerBlobDownload(blob, `rph-${safeName || 'infografik'}.png`);
      setExportToast('Imej PNG bersaiz A4 beresolusi tinggi telah dimuat turun.');
      setTimeout(() => setExportToast(null), 3500);
    } catch (err: any) {
      setExportError(err?.message || 'Gagal mengeksport gambar PNG. Sila cuba lagi.');
    }
  };

  const handleExportPdf = async () => {
    setExportError(null);
    await flushActiveInlineEdit();
    setIsExporting(true);
    try {
      const pdfBlob = await generateEditableVectorPdf(activeRph, posterRef.current);
      const safeName = activeRph.mataPelajaran.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      triggerBlobDownload(pdfBlob, `rph-${safeName || 'infografik'}.pdf`);
      setExportToast('Fail PDF vektor berkualiti tinggi (teks boleh disunting) muat 1 A4 telah dimuat turun.');
      setTimeout(() => setExportToast(null), 4000);
    } catch (err: any) {
      setExportError(err?.message || 'Gagal mengeksport PDF. Sila cuba lagi.');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones, single row */}
      <header className="h-14 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-8 shrink-0 no-print">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('jana');
          }}
          className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          RPH Studio
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => setActiveTab('jana')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'jana' ? 'text-sky-700 font-semibold' : ''
            }`}
          >
            Penjana
          </button>
          <button
            type="button"
            onClick={() => setIsLibraryOpen(true)}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Pustaka RPH
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'audit' ? 'text-sky-700 font-semibold' : ''
            }`}
          >
            Audit RPH
          </button>
          <button
            type="button"
            onClick={() => setIsGuideOpen(true)}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Panduan
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={isExporting}
            onClick={handleExportPdf}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isExporting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>Eksport PDF</span>
          </button>
        </div>
      </header>

      {/* Main Split Studio */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        <InputGeneratorPanel
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          rph={activeRph}
          onUpdateRph={updateActiveRph}
          activeSection={activeSection}
          setActiveSection={setActiveSection}
          activeStepIndex={activeStepIndex}
          setActiveStepIndex={setActiveStepIndex}
          onGenerateRph={handleGenerateRph}
          isGenerating={isGenerating}
          generationStatus={generationStatus}
          generationError={generationError}
          auditReport={auditReport}
          onAutoFixMinutes={() => updateActiveRph(autoFixMinutes)}
          lockedFields={lockedFields}
          setLockedFields={setLockedFields}
        />

        {/* Right Infographic Stage */}
        <main className="flex-1 flex flex-col min-w-0 bg-slate-100/80">
          {/* Workspace Toolbar */}
          <div className="bg-white border-b border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                  Tema:
                </span>
                <select
                  value={activeRph.temaWarna}
                  onChange={(e) =>
                    updateActiveRph((p) => ({
                      ...p,
                      temaWarna: e.target.value as SubjectThemeId,
                    }))
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  {Object.values(POSTER_THEMES).map((theme) => (
                    <option key={theme.id} value={theme.id}>
                      {theme.nama}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                  Gaya:
                </span>
                <select
                  value={activeRph.gayaRekaan || 'poster-ceria'}
                  onChange={(e) =>
                    updateActiveRph((p) => ({
                      ...p,
                      gayaRekaan: e.target.value as PosterLayoutStyle,
                    }))
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="poster-ceria">Poster Ceria</option>
                  <option value="kad-stesen">Kad Stesen / 5E</option>
                  <option value="misi-gamifikasi">Misi Gamifikasi</option>
                  <option value="inklusif-lembut">Mesra MBPK</option>
                  <option value="korporat-kemas">Kemas Rasmi</option>
                </select>
              </div>

              <div className="inline-flex items-center">
                <button
                  type="button"
                  disabled={Boolean(lockedFields.modRefleksi)}
                  onClick={() => {
                    if (lockedFields.modRefleksi) return;
                    updateActiveRph((p) => ({
                      ...p,
                      modRefleksi: p.modRefleksi === 'kosong' ? 'draf' : 'kosong',
                    }));
                  }}
                  title={
                    lockedFields.modRefleksi
                      ? 'Mod refleksi dikunci — buka kunci dahulu untuk ubah'
                      : 'Tukar paparan Refleksi Kosong atau Auto Refleksi (Draf AI)'
                  }
                  className={`inline-flex items-center gap-1.5 rounded-l-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                    lockedFields.modRefleksi
                      ? 'border-amber-300 bg-amber-50/70 text-amber-900 cursor-not-allowed'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 text-slate-500" />
                  <span>
                    Refleksi: {activeRph.modRefleksi === 'kosong' ? 'Kosong' : 'Auto AI'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setLockedFields((prev) => ({
                      ...prev,
                      modRefleksi: !prev.modRefleksi,
                    }))
                  }
                  title={
                    lockedFields.modRefleksi
                      ? 'Mod Refleksi dikunci — klik untuk buka kunci'
                      : 'Kunci pilihan Mod Refleksi ini'
                  }
                  aria-label="Kunci atau buka kunci mod refleksi"
                  className={`inline-flex items-center justify-center rounded-r-lg border-y border-r px-2 py-1.5 text-xs transition-colors cursor-pointer ${
                    lockedFields.modRefleksi
                      ? 'border-amber-300 bg-amber-100 text-amber-800 hover:bg-amber-200'
                      : 'border-slate-300 bg-slate-50 text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {lockedFields.modRefleksi ? (
                    <Lock className="w-3.5 h-3.5" />
                  ) : (
                    <Unlock className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setInlineEditEnabled((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  inlineEditEnabled
                    ? 'border-sky-300 bg-sky-50 text-sky-800 hover:bg-sky-100'
                    : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>{inlineEditEnabled ? 'Edit Teks Terus: Aktif' : 'Edit Teks Terus: Kunci'}</span>
              </button>

              <div className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-1.5 py-1">
                <button
                  type="button"
                  title="Kecilkan"
                  onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.1).toFixed(2))))}
                  className="p-1 rounded text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="px-1.5 font-mono text-xs font-semibold text-slate-700 tabular-nums">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  title="Besarkan"
                  onClick={() => setZoom((z) => Math.min(1.15, Number((z + 0.1).toFixed(2))))}
                  className="p-1 rounded text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsLibraryOpen(true)}
                className="md:hidden rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                Pustaka ({savedRphs.length})
              </button>
              <button
                type="button"
                disabled={isExporting}
                onClick={handleExportPng}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Eksport PNG</span>
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak A4</span>
              </button>
            </div>
          </div>

          {/* Notification Toast & Export Error */}
          {exportToast && (
            <div className="mx-4 mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-900 flex items-center gap-2 no-print">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{exportToast}</span>
            </div>
          )}
          {exportError && (
            <div className="mx-4 mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-800 flex items-center justify-between gap-2 no-print">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{exportError}</span>
              </div>
              <button
                type="button"
                onClick={() => setExportError(null)}
                className="text-[11px] font-semibold text-rose-700 hover:underline cursor-pointer"
              >
                Tutup
              </button>
            </div>
          )}

          {/* Poster Canvas Scroll Viewport */}
          <div className="flex-1 overflow-auto p-6 flex justify-center items-start print-canvas-wrapper">
            <div
              style={{
                transform: isExporting ? 'none' : `scale(${zoom})`,
                transformOrigin: 'top center',
              }}
              className="transition-transform duration-150 ease-out print-zoom-reset"
            >
              <InfographicPoster
                rph={activeRph}
                activeSection={activeTab === 'sunting' ? activeSection : null}
                onSelectSection={handleSelectSection}
                onUpdateRph={updateActiveRph}
                inlineEditEnabled={inlineEditEnabled}
                posterRef={posterRef}
                isExporting={isExporting}
              />
            </div>
          </div>
        </main>
      </div>

      <LibraryDrawer
        isOpen={isLibraryOpen}
        onClose={() => setIsLibraryOpen(false)}
        savedRphs={savedRphs}
        activeRphId={activeRph.id}
        onSelectRph={(doc) => setActiveRphId(doc.id)}
        onDuplicateRph={handleDuplicateRph}
        onDeleteRph={handleDeleteRph}
        onImportRphs={handleImportRphs}
      />

      <GuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
    </div>
  );
}
