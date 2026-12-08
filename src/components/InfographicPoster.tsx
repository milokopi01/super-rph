import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  ClipboardCheck,
  Heart,
  Lightbulb,
  ListChecks,
  ShieldCheck,
  Sprout,
  Star,
  Target,
  Users,
} from 'lucide-react';
import { POSTER_THEMES } from '../data/presets';
import { EditableSectionId, RphDocument } from '../types/rph';
import { BbmCardIcon, IllustrationRenderer } from './SubjectIllustrations';

const A4_WIDTH = 920;
const A4_HEIGHT = 1301;

interface EditableTextProps {
  value: string;
  onCommit: (nextValue: string) => void;
  enabled: boolean;
  multiline?: boolean;
  allowEmpty?: boolean;
  placeholder?: string;
  className?: string;
  as?: 'span' | 'div' | 'p';
}

const EditableText: React.FC<EditableTextProps> = ({
  value,
  onCommit,
  enabled,
  multiline = false,
  allowEmpty = false,
  placeholder,
  className = '',
  as = 'span',
}) => {
  const ref = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (document.activeElement !== el && el.textContent !== value) {
      el.textContent = value;
    }
  }, [value, enabled]);

  const handleBlur = (e: React.FocusEvent<HTMLElement>) => {
    const raw = (e.currentTarget.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (!raw && !allowEmpty) {
      e.currentTarget.textContent = value;
      return;
    }
    if (raw !== value) {
      onCommit(raw);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (!multiline && e.key === 'Enter') {
      e.preventDefault();
      e.currentTarget.blur();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.currentTarget.textContent = value;
      e.currentTarget.blur();
    }
  };

  const sharedProps = {
    ref: ref as any,
    contentEditable: enabled,
    suppressContentEditableWarning: true,
    onBlur: enabled ? handleBlur : undefined,
    onKeyDown: enabled ? handleKeyDown : undefined,
    title: enabled ? placeholder || 'Klik untuk sunting teks terus' : undefined,
    className: `${className} ${
      enabled
        ? 'outline-none rounded-xs hover:bg-sky-500/10 focus:bg-white focus:text-slate-900 focus:ring-2 focus:ring-sky-500 focus:px-1 transition-colors cursor-text'
        : ''
    }`,
  };

  if (as === 'div') {
    return <div {...sharedProps} />;
  }
  if (as === 'p') {
    return <p {...sharedProps} />;
  }
  return <span {...sharedProps} />;
};

interface InfographicPosterProps {
  rph: RphDocument;
  activeSection: EditableSectionId | null;
  onSelectSection: (section: EditableSectionId, stepIndex?: number) => void;
  onUpdateRph?: (updater: (prev: RphDocument) => RphDocument) => void;
  inlineEditEnabled?: boolean;
  posterRef?: React.RefObject<HTMLDivElement | null>;
  isExporting?: boolean;
}

export const InfographicPoster: React.FC<InfographicPosterProps> = ({
  rph,
  activeSection,
  onSelectSection,
  onUpdateRph,
  inlineEditEnabled = true,
  posterRef,
  isExporting = false,
}) => {
  const canInlineEdit = Boolean(onUpdateRph) && inlineEditEnabled && !isExporting;
  const theme = POSTER_THEMES[rph.temaWarna] || POSTER_THEMES['pj-ceria'];
  const layoutStyle = rph.gayaRekaan || 'poster-ceria';
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [fitScale, setFitScale] = useState<number>(1);

  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return;

    const recalc = () => {
      const naturalHeight = el.scrollHeight;
      if (naturalHeight > A4_HEIGHT) {
        setFitScale(Math.max(0.68, Number((A4_HEIGHT / naturalHeight).toFixed(4))));
      } else {
        setFitScale(1);
      }
    };

    recalc();
    const observer = new ResizeObserver(recalc);
    observer.observe(el);
    return () => observer.disconnect();
  }, [rph, layoutStyle]);

  const cardRadius =
    layoutStyle === 'korporat-kemas'
      ? 'rounded-lg'
      : layoutStyle === 'misi-gamifikasi'
        ? 'rounded-xl'
        : 'rounded-2xl';
  const cardBorderStyle =
    layoutStyle === 'korporat-kemas'
      ? '1px solid #cbd5e1'
      : layoutStyle === 'kad-stesen'
        ? '2px dashed #94a3b8'
        : '2px solid #e2e8f0';

  const sectionRing = (id: EditableSectionId) =>
    !isExporting && activeSection === id
      ? 'ring-2 ring-sky-500 ring-offset-2'
      : !isExporting
        ? 'hover:ring-2 hover:ring-sky-400/60 transition-shadow cursor-pointer'
        : '';

  return (
    <div
      ref={posterRef}
      className={`rph-poster-sheet shrink-0 ${cardRadius} overflow-hidden shadow-lg ${isExporting ? 'select-none' : 'select-text'} relative`}
      style={{
        width: `${A4_WIDTH}px`,
        height: `${A4_HEIGHT}px`,
        background:
          layoutStyle === 'korporat-kemas'
            ? '#ffffff'
            : `linear-gradient(180deg, ${theme.canvasGradientTop} 0%, ${theme.canvasBg} 45%, ${theme.canvasGradientBottom} 100%)`,
        color: '#0f172a',
        border: '1px solid #cbd5e1',
      }}
    >
      <div
        ref={contentRef}
        className="w-full p-3.5 flex flex-col justify-between gap-2.5"
        style={{
          minHeight: `${A4_HEIGHT}px`,
          transform: fitScale < 1 ? `scale(${fitScale})` : undefined,
          transformOrigin: 'top center',
        }}
      >
        {/* TOP HEADER & MAKLUMAT PENGAJARAN */}
        <div className="grid grid-cols-12 gap-3 items-stretch">
          {/* Tajuk Utama */}
          <div
            onClick={() => onSelectSection('maklumat')}
            className={`col-span-4 rounded-2xl p-3 flex flex-col justify-center items-center text-center shadow-sm ${sectionRing('maklumat')}`}
            style={{ backgroundColor: '#ffffff', border: cardBorderStyle }}
          >
            <div
              className="w-full rounded-xl px-3 py-2.5 text-white font-display font-extrabold tracking-tight leading-tight shadow-sm"
              style={{ backgroundColor: theme.bannerBg }}
            >
              <div className="text-[19px]">RANCANGAN</div>
              <div className="text-[19px]">PENGAJARAN HARIAN</div>
              <div className="text-[22px] tracking-wide">(RPH)</div>
            </div>
            <div
              className="w-full mt-2 rounded-lg px-2.5 py-1.5 font-display font-extrabold text-[13px] leading-snug uppercase"
              style={{
                backgroundColor: theme.bannerSubBg,
                color: theme.bannerSubText,
                border: '1.5px solid rgba(15,23,42,0.12)',
              }}
            >
              <div>
                <EditableText
                  as="div"
                  value={rph.mataPelajaran}
                  enabled={canInlineEdit}
                  onCommit={(v) => onUpdateRph?.((p) => ({ ...p, mataPelajaran: v }))}
                />
              </div>
              <div className="text-[11px] font-bold opacity-90 flex items-center justify-center gap-1">
                <EditableText
                  value={rph.tahunTingkatan}
                  enabled={canInlineEdit}
                  onCommit={(v) => onUpdateRph?.((p) => ({ ...p, tahunTingkatan: v }))}
                />
                <span>·</span>
                <span>{rph.aliran}</span>
              </div>
            </div>
            <div className="mt-2 text-[10px] text-slate-600 font-medium flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 tabular-nums">
              <EditableText
                value={rph.tarikhPdP}
                enabled={canInlineEdit}
                onCommit={(v) => onUpdateRph?.((p) => ({ ...p, tarikhPdP: v }))}
              />
              <span>·</span>
              <EditableText
                value={rph.masaPdP}
                enabled={canInlineEdit}
                onCommit={(v) => onUpdateRph?.((p) => ({ ...p, masaPdP: v }))}
              />
              <span>·</span>
              <span>{rph.tempohMinit} minit</span>
            </div>
          </div>

          {/* Kotak Maklumat Pengajaran */}
          <div
            onClick={() => onSelectSection('maklumat')}
            className={`col-span-5 ${cardRadius} overflow-hidden shadow-sm flex flex-col ${sectionRing('maklumat')}`}
            style={{ backgroundColor: '#ffffff', border: cardBorderStyle }}
          >
            <div
              className="px-3 py-1.5 text-white font-display font-bold text-[12px] flex items-center gap-2 tracking-wide uppercase"
              style={{ backgroundColor: theme.maklumatHeaderBg }}
            >
              <ClipboardCheck className="w-4 h-4 shrink-0" />
              <span>Maklumat Pengajaran</span>
            </div>
            <div className="p-2.5 text-[10.5px] leading-snug space-y-1 flex-1">
              <div className="grid grid-cols-12 gap-1">
                <span className="col-span-4 font-bold text-slate-800">Tajuk / Murid</span>
                <span className="col-span-8 text-slate-700 font-medium">
                  :{' '}
                  <EditableText
                    value={rph.tajuk}
                    enabled={canInlineEdit}
                    onCommit={(v) => onUpdateRph?.((p) => ({ ...p, tajuk: v }))}
                  />{' '}
                  (
                  <EditableText
                    value={rph.bilanganMurid}
                    enabled={canInlineEdit}
                    onCommit={(v) => onUpdateRph?.((p) => ({ ...p, bilanganMurid: v }))}
                  />
                  )
                </span>
              </div>
              <div className="grid grid-cols-12 gap-1">
                <span className="col-span-4 font-bold text-slate-800">Std. Kandungan</span>
                <span className="col-span-8 text-slate-700">
                  :{' '}
                  <EditableText
                    value={rph.standardKandungan}
                    multiline
                    enabled={canInlineEdit}
                    onCommit={(v) => onUpdateRph?.((p) => ({ ...p, standardKandungan: v }))}
                  />
                </span>
              </div>
              <div className="grid grid-cols-12 gap-1">
                <span className="col-span-4 font-bold text-slate-800">Std. Pembelajaran</span>
                <span className="col-span-8 text-slate-700">
                  :{' '}
                  <EditableText
                    value={rph.standardPembelajaran}
                    multiline
                    enabled={canInlineEdit}
                    onCommit={(v) => onUpdateRph?.((p) => ({ ...p, standardPembelajaran: v }))}
                  />
                </span>
              </div>
              <div className="pt-1 border-t border-slate-100 space-y-0.5">
                <div className="grid grid-cols-12 gap-1">
                  <span className="col-span-4 font-semibold text-slate-700">{rph.domainLabel1}</span>
                  <span className="col-span-8 text-slate-600">
                    :{' '}
                    <EditableText
                      value={rph.domainNilai1}
                      enabled={canInlineEdit}
                      onCommit={(v) => onUpdateRph?.((p) => ({ ...p, domainNilai1: v }))}
                    />
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-1">
                  <span className="col-span-4 font-semibold text-slate-700">{rph.domainLabel2}</span>
                  <span className="col-span-8 text-slate-600">
                    :{' '}
                    <EditableText
                      value={rph.domainNilai2}
                      enabled={canInlineEdit}
                      onCommit={(v) => onUpdateRph?.((p) => ({ ...p, domainNilai2: v }))}
                    />
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-1">
                  <span className="col-span-4 font-semibold text-slate-700">{rph.domainLabel3}</span>
                  <span className="col-span-8 text-slate-600">
                    :{' '}
                    <EditableText
                      value={rph.domainNilai3}
                      enabled={canInlineEdit}
                      onCommit={(v) => onUpdateRph?.((p) => ({ ...p, domainNilai3: v }))}
                    />
                  </span>
                </div>
              </div>
              <div className="pt-1 border-t border-slate-100 space-y-0.5">
                <div className="grid grid-cols-12 gap-1">
                  <span className="col-span-4 font-bold text-slate-800">Nilai Tambah</span>
                  <span className="col-span-8 text-slate-700">
                    :{' '}
                    <EditableText
                      value={rph.nilaiTambah}
                      enabled={canInlineEdit}
                      onCommit={(v) => onUpdateRph?.((p) => ({ ...p, nilaiTambah: v }))}
                    />
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-1">
                  <span className="col-span-4 font-bold text-slate-800">Karakter</span>
                  <span className="col-span-8 text-slate-700">
                    :{' '}
                    <EditableText
                      value={rph.pembentukanKarakter}
                      enabled={canInlineEdit}
                      onCommit={(v) => onUpdateRph?.((p) => ({ ...p, pembentukanKarakter: v }))}
                    />
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Hero Maskot & Slogan */}
          <div
            onClick={() => onSelectSection('maklumat')}
            className={`col-span-3 rounded-2xl p-2 flex flex-col justify-between shadow-sm relative overflow-hidden ${sectionRing('maklumat')}`}
            style={{ backgroundColor: '#ffffff', border: cardBorderStyle }}
          >
            <div
              data-illustration-slot="hero"
              className="h-[118px] w-full flex items-center justify-center overflow-hidden rounded-xl"
            >
              <IllustrationRenderer
                illustration={rph.ilustrasiHero}
                alt="Ilustrasi utama RPH"
                className="w-full h-full object-contain"
              />
            </div>
            <div
              className="mt-1.5 rounded-xl px-2.5 py-1.5 text-white text-center font-display font-bold text-[10.5px] leading-tight shadow-sm"
              style={{ backgroundColor: theme.heroSloganBg }}
            >
              <EditableText
                as="div"
                value={rph.sloganHeader}
                enabled={canInlineEdit}
                onCommit={(v) => onUpdateRph?.((p) => ({ ...p, sloganHeader: v }))}
              />
            </div>
          </div>
        </div>

        {/* BARIS 2: OBJEKTIF, KRITERIA KEJAYAAN, BBM */}
        <div className="grid grid-cols-12 gap-3 items-stretch">
          {/* Objektif Pembelajaran */}
          <div
            onClick={() => onSelectSection('objektif')}
            className={`col-span-4 ${cardRadius} overflow-hidden shadow-sm flex flex-col ${sectionRing('objektif')}`}
            style={{ backgroundColor: '#ffffff', border: cardBorderStyle }}
          >
            <div
              className="px-3 py-1.5 text-white font-display font-bold text-[12px] flex items-center gap-2 uppercase tracking-wide"
              style={{ backgroundColor: theme.objektifHeaderBg }}
            >
              <Target className="w-4 h-4 shrink-0" />
              <span>Objektif Pembelajaran</span>
            </div>
            <div className="p-3 text-[10.5px] leading-relaxed flex-1 space-y-2">
              <p className="font-bold text-slate-800">
                Pada akhir pengajaran dan pembelajaran, murid dapat:
              </p>
              <div className="space-y-2">
                {rph.objektifPembelajaran.map((obj, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span
                      className="w-5 h-5 rounded-full text-white font-display font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5 tabular-nums"
                      style={{ backgroundColor: theme.objektifAccent }}
                    >
                      {i + 1}
                    </span>
                    <EditableText
                      as="p"
                      multiline
                      value={obj}
                      enabled={canInlineEdit}
                      className="text-slate-700 flex-1"
                      onCommit={(v) =>
                        onUpdateRph?.((p) => ({
                          ...p,
                          objektifPembelajaran: p.objektifPembelajaran.map((item, idx) =>
                            idx === i ? v : item
                          ),
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Kriteria Kejayaan */}
          <div
            onClick={() => onSelectSection('kriteria')}
            className={`col-span-4 ${cardRadius} overflow-hidden shadow-sm flex flex-col ${sectionRing('kriteria')}`}
            style={{ backgroundColor: '#ffffff', border: cardBorderStyle }}
          >
            <div
              className="px-3 py-1.5 text-white font-display font-bold text-[12px] flex items-center gap-2 uppercase tracking-wide"
              style={{ backgroundColor: theme.kriteriaHeaderBg }}
            >
              <Star className="w-4 h-4 shrink-0" />
              <span>Kriteria Kejayaan</span>
            </div>
            <div className="p-3 text-[10.5px] leading-relaxed flex-1 space-y-2">
              <p className="font-bold text-slate-800">Murid dianggap berjaya apabila dapat:</p>
              <div className="space-y-1.5">
                {rph.kriteriaKejayaan.map((item, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <span
                      className="w-4 h-4 rounded-full text-white flex items-center justify-center shrink-0 mt-0.5"
                      style={{ backgroundColor: theme.kriteriaAccent }}
                    >
                      <Check className="w-2.5 h-2.5" strokeWidth={3} />
                    </span>
                    <EditableText
                      as="p"
                      multiline
                      value={item}
                      enabled={canInlineEdit}
                      className="text-slate-700 flex-1"
                      onCommit={(v) =>
                        onUpdateRph?.((p) => ({
                          ...p,
                          kriteriaKejayaan: p.kriteriaKejayaan.map((it, idx) =>
                            idx === i ? v : it
                          ),
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bahan Bantu Mengajar (BBM) */}
          <div
            onClick={() => onSelectSection('bbm')}
            className={`col-span-4 ${cardRadius} overflow-hidden shadow-sm flex flex-col ${sectionRing('bbm')}`}
            style={{ backgroundColor: '#ffffff', border: cardBorderStyle }}
          >
            <div
              className="px-3 py-1.5 text-white font-display font-bold text-[12px] flex items-center gap-2 uppercase tracking-wide"
              style={{ backgroundColor: theme.bbmHeaderBg }}
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Bahan Bantu Mengajar (BBM)</span>
            </div>
            <div className="p-3 text-[10.5px] leading-snug flex-1 flex flex-col justify-between gap-2">
              <ul className="space-y-1 text-slate-700 list-disc pl-4">
                {rph.bahanBantuMengajar.map((item, i) => (
                  <li key={i}>
                    <EditableText
                      value={item}
                      enabled={canInlineEdit}
                      onCommit={(v) =>
                        onUpdateRph?.((p) => ({
                          ...p,
                          bahanBantuMengajar: p.bahanBantuMengajar.map((it, idx) =>
                            idx === i ? v : it
                          ),
                        }))
                      }
                    />
                  </li>
                ))}
              </ul>
              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {rph.kadBbmVisual.slice(0, 4).map((card, i) => (
                  <div
                    key={i}
                    className="rounded-lg p-1.5 flex flex-col items-center justify-center text-center"
                    style={{ backgroundColor: '#f8fafc', border: '1px solid #cbd5e1' }}
                  >
                    <BbmCardIcon iconKey={card.iconKey} color={theme.bbmAccent} />
                    <EditableText
                      as="span"
                      value={card.label}
                      enabled={canInlineEdit}
                      className="mt-1 font-display font-bold text-[8.5px] text-slate-800 tracking-tight truncate w-full"
                      onCommit={(v) =>
                        onUpdateRph?.((p) => ({
                          ...p,
                          kadBbmVisual: p.kadBbmVisual.map((k, idx) =>
                            idx === i ? { ...k, label: v.toUpperCase() } : k
                          ),
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* BARIS 3: 4. ELEMEN PENGAJARAN & 5. PENILAIAN / PENTAKSIRAN */}
        <div className="grid grid-cols-12 gap-3 items-stretch">
          {/* 4. Elemen Pengajaran */}
          <div
            onClick={() => onSelectSection('elemen')}
            className={`col-span-7 ${cardRadius} overflow-hidden shadow-sm flex flex-col ${sectionRing('elemen')}`}
            style={{ backgroundColor: '#ffffff', border: cardBorderStyle }}
          >
            <div
              className="px-3 py-1.5 text-white font-display font-bold text-[12px] flex items-center gap-2 uppercase tracking-wide"
              style={{ backgroundColor: theme.elemenHeaderBg }}
            >
              <Lightbulb className="w-4 h-4 shrink-0" />
              <span>4. Elemen Pengajaran</span>
            </div>
            <div className="p-3 text-[10.5px] leading-snug grid grid-cols-12 gap-3 flex-1">
              <div className="col-span-7 space-y-1.5">
                <div className="grid grid-cols-12 gap-1">
                  <span className="col-span-4 font-bold text-slate-800">Pendekatan</span>
                  <span className="col-span-8 text-slate-700">
                    :{' '}
                    <EditableText
                      value={rph.elemenPengajaran.pendekatan}
                      multiline
                      enabled={canInlineEdit}
                      onCommit={(v) =>
                        onUpdateRph?.((p) => ({
                          ...p,
                          elemenPengajaran: { ...p.elemenPengajaran, pendekatan: v },
                        }))
                      }
                    />
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-1">
                  <span className="col-span-4 font-bold text-slate-800">PAK21</span>
                  <span className="col-span-8 text-slate-700">
                    :{' '}
                    <EditableText
                      value={rph.elemenPengajaran.pak21}
                      multiline
                      enabled={canInlineEdit}
                      onCommit={(v) =>
                        onUpdateRph?.((p) => ({
                          ...p,
                          elemenPengajaran: { ...p.elemenPengajaran, pak21: v },
                        }))
                      }
                    />
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-1">
                  <span className="col-span-4 font-bold text-slate-800">EMK</span>
                  <span className="col-span-8 text-slate-700">
                    :{' '}
                    <EditableText
                      value={rph.elemenPengajaran.emk}
                      multiline
                      enabled={canInlineEdit}
                      onCommit={(v) =>
                        onUpdateRph?.((p) => ({
                          ...p,
                          elemenPengajaran: { ...p.elemenPengajaran, emk: v },
                        }))
                      }
                    />
                  </span>
                </div>
                <div className="grid grid-cols-12 gap-1">
                  <span className="col-span-4 font-bold text-slate-800">
                    {rph.elemenPengajaran.kemahiranBerfikirLabel}
                  </span>
                  <span className="col-span-8 text-slate-700">
                    :{' '}
                    <EditableText
                      value={rph.elemenPengajaran.kemahiranBerfikir}
                      multiline
                      enabled={canInlineEdit}
                      onCommit={(v) =>
                        onUpdateRph?.((p) => ({
                          ...p,
                          elemenPengajaran: { ...p.elemenPengajaran, kemahiranBerfikir: v },
                        }))
                      }
                    />
                  </span>
                </div>
              </div>
              <div
                className="col-span-5 pl-3 space-y-2"
                style={{ borderLeft: '1px solid #e2e8f0' }}
              >
                <div className="flex items-start gap-2">
                  <span
                    className="w-6 h-6 rounded-full text-white flex items-center justify-center shrink-0 mt-0.5"
                    style={{ backgroundColor: theme.objektifAccent }}
                  >
                    <Heart className="w-3.5 h-3.5" />
                  </span>
                  <div className="flex-1">
                    <div className="font-bold text-slate-800">Nilai Murni</div>
                    <EditableText
                      as="div"
                      multiline
                      value={rph.elemenPengajaran.nilaiMurni}
                      enabled={canInlineEdit}
                      className="text-slate-600"
                      onCommit={(v) =>
                        onUpdateRph?.((p) => ({
                          ...p,
                          elemenPengajaran: { ...p.elemenPengajaran, nilaiMurni: v },
                        }))
                      }
                    />
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <span
                    className="w-6 h-6 rounded-full text-white flex items-center justify-center shrink-0 mt-0.5"
                    style={{ backgroundColor: theme.bbmAccent }}
                  >
                    <Users className="w-3.5 h-3.5" />
                  </span>
                  <div className="flex-1">
                    <div className="font-bold text-slate-800">
                      {rph.elemenPengajaran.elemenKhasLabel}
                    </div>
                    <EditableText
                      as="div"
                      multiline
                      value={rph.elemenPengajaran.elemenKhas}
                      enabled={canInlineEdit}
                      className="text-slate-600"
                      onCommit={(v) =>
                        onUpdateRph?.((p) => ({
                          ...p,
                          elemenPengajaran: { ...p.elemenPengajaran, elemenKhas: v },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 5. Penilaian / Pentaksiran */}
          <div
            onClick={() => onSelectSection('penilaian')}
            className={`col-span-5 ${cardRadius} overflow-hidden shadow-sm flex flex-col ${sectionRing('penilaian')}`}
            style={{ backgroundColor: '#ffffff', border: cardBorderStyle }}
          >
            <div
              className="px-3 py-1.5 text-white font-display font-bold text-[12px] flex items-center gap-2 uppercase tracking-wide"
              style={{ backgroundColor: theme.penilaianHeaderBg }}
            >
              <ListChecks className="w-4 h-4 shrink-0" />
              <span>5. Penilaian / Pentaksiran</span>
            </div>
            <div className="p-3 text-[10.5px] leading-snug space-y-1.5 flex-1">
              <div className="flex gap-1">
                <span className="font-bold text-slate-800 shrink-0">Kaedah :</span>
                <EditableText
                  value={rph.penilaian.kaedah}
                  enabled={canInlineEdit}
                  className="text-slate-700 flex-1"
                  onCommit={(v) =>
                    onUpdateRph?.((p) => ({ ...p, penilaian: { ...p.penilaian, kaedah: v } }))
                  }
                />
              </div>
              <div>
                <div className="font-bold text-slate-800 mb-0.5">Aspek yang dinilai:</div>
                <ul className="list-disc pl-4 space-y-0.5 text-slate-700">
                  {rph.penilaian.aspekDinilai.map((aspek, i) => (
                    <li key={i}>
                      <EditableText
                        value={aspek}
                        enabled={canInlineEdit}
                        onCommit={(v) =>
                          onUpdateRph?.((p) => ({
                            ...p,
                            penilaian: {
                              ...p.penilaian,
                              aspekDinilai: p.penilaian.aspekDinilai.map((it, idx) =>
                                idx === i ? v : it
                              ),
                            },
                          }))
                        }
                      />
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex gap-1 pt-0.5">
                <span className="font-bold text-slate-800 shrink-0">Instrumen :</span>
                <EditableText
                  value={rph.penilaian.instrumen}
                  enabled={canInlineEdit}
                  className="text-slate-700 flex-1"
                  onCommit={(v) =>
                    onUpdateRph?.((p) => ({ ...p, penilaian: { ...p.penilaian, instrumen: v } }))
                  }
                />
              </div>
            </div>
          </div>
        </div>

        {/* BARIS 4: 6. LANGKAH PENGAJARAN DAN PEMBELAJARAN */}
        <div
          className={`${cardRadius} overflow-hidden shadow-sm`}
          style={{ backgroundColor: '#ffffff', border: cardBorderStyle }}
        >
          <div
            onClick={() => onSelectSection('langkah', 0)}
            className={`px-3 py-1.5 text-white font-display font-bold text-[12px] flex items-center justify-between uppercase tracking-wide ${!isExporting ? 'cursor-pointer' : ''}`}
            style={{ backgroundColor: theme.langkahHeaderBg }}
          >
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 shrink-0" />
              <span>6. Langkah Pengajaran dan Pembelajaran</span>
            </div>
            <span className="font-mono text-[11px] tabular-nums opacity-95">
              Jumlah: {rph.langkahPdP.reduce((s, st) => s + (Number(st.minit) || 0), 0)} minit
            </span>
          </div>

          <div className="p-2.5 grid grid-cols-4 gap-2.5 items-stretch">
            {rph.langkahPdP.map((step, idx) => {
              const sc = theme.stepColors[idx % 4];
              const isLightBubble = sc.bubbleBg === '#fef08a' || sc.bubbleBg === '#fde68a' || sc.bubbleBg === '#fef3c7' || sc.bubbleBg === '#e2e8f0';
              const stepPrefix =
                layoutStyle === 'misi-gamifikasi'
                  ? `MISI 0${idx + 1} · `
                  : layoutStyle === 'kad-stesen'
                    ? `STESEN 0${idx + 1} · `
                    : '';
              return (
                <div
                  key={step.id}
                  onClick={() => onSelectSection('langkah', idx)}
                  className={`${layoutStyle === 'korporat-kemas' ? 'rounded-lg' : 'rounded-xl'} overflow-hidden flex flex-col justify-between ${sectionRing('langkah')}`}
                  style={{
                    backgroundColor: layoutStyle === 'korporat-kemas' ? '#f8fafc' : sc.bg,
                    border:
                      layoutStyle === 'kad-stesen'
                        ? `1.5px dashed ${sc.border}`
                        : `1.5px solid ${sc.border}`,
                  }}
                >
                  <div>
                    <div
                      className="px-2.5 py-2 text-center font-display font-extrabold text-[11px] leading-tight"
                      style={{ backgroundColor: sc.headerBg, color: sc.text }}
                    >
                      <div className="uppercase">
                        {stepPrefix}
                        <EditableText
                          value={step.fasa}
                          enabled={canInlineEdit}
                          onCommit={(v) =>
                            onUpdateRph?.((p) => ({
                              ...p,
                              langkahPdP: p.langkahPdP.map((s, si) =>
                                si === idx ? { ...s, fasa: v } : s
                              ),
                            }))
                          }
                        />
                      </div>
                      <div className="font-mono text-[10px] font-semibold tabular-nums opacity-90">
                        (
                        <EditableText
                          value={String(step.minit)}
                          enabled={canInlineEdit}
                          onCommit={(v) => {
                            const num = Math.max(1, Math.min(120, parseInt(v, 10) || step.minit));
                            onUpdateRph?.((p) => ({
                              ...p,
                              langkahPdP: p.langkahPdP.map((s, si) =>
                                si === idx ? { ...s, minit: num } : s
                              ),
                            }));
                          }}
                        />{' '}
                        minit)
                      </div>
                    </div>
                    <div className="p-2.5 text-[10px] leading-snug space-y-1.5">
                      <div className="font-bold text-slate-900">
                        Aktiviti:{' '}
                        <EditableText
                          value={step.tajukAktiviti}
                          enabled={canInlineEdit}
                          onCommit={(v) =>
                            onUpdateRph?.((p) => ({
                              ...p,
                              langkahPdP: p.langkahPdP.map((s, si) =>
                                si === idx ? { ...s, tajukAktiviti: v } : s
                              ),
                            }))
                          }
                        />
                      </div>
                      <ol className="space-y-1 text-slate-700 list-decimal pl-3.5">
                        {step.langkah.map((item, li) => (
                          <li key={li}>
                            <EditableText
                              multiline
                              value={item}
                              enabled={canInlineEdit}
                              onCommit={(v) =>
                                onUpdateRph?.((p) => ({
                                  ...p,
                                  langkahPdP: p.langkahPdP.map((s, si) =>
                                    si === idx
                                      ? {
                                          ...s,
                                          langkah: s.langkah.map((lItem, lIdx) =>
                                            lIdx === li ? v : lItem
                                          ),
                                        }
                                      : s
                                  ),
                                }))
                              }
                            />
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>

                  <div className="px-2 pb-2 pt-1 space-y-1.5">
                    <div
                      className="rounded-xl px-2 py-1 text-center font-display font-bold text-[9.5px] leading-tight shadow-xs"
                      style={{
                        backgroundColor: sc.bubbleBg,
                        color: isLightBubble ? '#0f172a' : '#ffffff',
                      }}
                    >
                      <EditableText
                        as="div"
                        multiline
                        value={step.gelembungDialog}
                        enabled={canInlineEdit}
                        onCommit={(v) =>
                          onUpdateRph?.((p) => ({
                            ...p,
                            langkahPdP: p.langkahPdP.map((s, si) =>
                              si === idx ? { ...s, gelembungDialog: v } : s
                            ),
                          }))
                        }
                      />
                    </div>
                    <div
                      data-illustration-slot={`step-${idx}`}
                      className="h-[92px] w-full flex items-center justify-center overflow-hidden rounded-lg bg-white/70 p-1"
                    >
                      <IllustrationRenderer
                        illustration={step.ilustrasi}
                        alt={step.tajukAktiviti}
                        className="w-full h-full object-contain"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* BARIS 5: 7. PEMULIHAN & PENGAYAAN, 8. KESELAMATAN, 9. REFLEKSI GURU */}
        <div className="grid grid-cols-12 gap-3 items-stretch">
          {/* 7. Pemulihan dan Pengayaan */}
          <div
            onClick={() => onSelectSection('pemulihan')}
            className={`col-span-4 ${cardRadius} overflow-hidden shadow-sm flex flex-col ${sectionRing('pemulihan')}`}
            style={{ backgroundColor: '#ffffff', border: cardBorderStyle }}
          >
            <div
              className="px-3 py-1.5 text-white font-display font-bold text-[11.5px] flex items-center gap-2 uppercase tracking-wide"
              style={{ backgroundColor: theme.pemulihanHeaderBg }}
            >
              <Sprout className="w-4 h-4 shrink-0" />
              <span>7. Pemulihan dan Pengayaan</span>
            </div>
            <div className="p-2.5 grid grid-cols-2 gap-2.5 text-[10px] leading-snug flex-1">
              <div>
                <div
                  className="font-display font-bold mb-1 flex items-center gap-1"
                  style={{ color: theme.pengayaanAccent }}
                >
                  <Star className="w-3 h-3" />
                  <span>Pemulihan</span>
                </div>
                <ul className="list-disc pl-3.5 space-y-1 text-slate-700">
                  {rph.pemulihan.map((item, i) => (
                    <li key={i}>
                      <EditableText
                        multiline
                        value={item}
                        enabled={canInlineEdit}
                        onCommit={(v) =>
                          onUpdateRph?.((p) => ({
                            ...p,
                            pemulihan: p.pemulihan.map((it, idx) => (idx === i ? v : it)),
                          }))
                        }
                      />
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pl-2" style={{ borderLeft: '1px solid #e2e8f0' }}>
                <div
                  className="font-display font-bold mb-1 flex items-center gap-1"
                  style={{ color: theme.pengayaanAccent }}
                >
                  <Star className="w-3 h-3" />
                  <span>Pengayaan</span>
                </div>
                <ul className="list-disc pl-3.5 space-y-1 text-slate-700">
                  {rph.pengayaan.map((item, i) => (
                    <li key={i}>
                      <EditableText
                        multiline
                        value={item}
                        enabled={canInlineEdit}
                        onCommit={(v) =>
                          onUpdateRph?.((p) => ({
                            ...p,
                            pengayaan: p.pengayaan.map((it, idx) => (idx === i ? v : it)),
                          }))
                        }
                      />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* 8. Keselamatan / Pengurusan */}
          <div
            onClick={() => onSelectSection('keselamatan')}
            className={`col-span-4 ${cardRadius} overflow-hidden shadow-sm flex flex-col ${sectionRing('keselamatan')}`}
            style={{ backgroundColor: '#ffffff', border: cardBorderStyle }}
          >
            <div
              className="px-3 py-1.5 text-white font-display font-bold text-[11.5px] flex items-center gap-2 uppercase tracking-wide"
              style={{ backgroundColor: theme.keselamatanHeaderBg }}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>
                8.{' '}
                <EditableText
                  value={rph.tajukKeselamatan}
                  enabled={canInlineEdit}
                  onCommit={(v) => onUpdateRph?.((p) => ({ ...p, tajukKeselamatan: v }))}
                />
              </span>
            </div>
            <div className="p-2.5 text-[10px] leading-snug flex-1 flex flex-col justify-between gap-2">
              <ul className="space-y-1 text-slate-700">
                {rph.keselamatan.map((item, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span
                      className="w-3.5 h-3.5 rounded-full text-white flex items-center justify-center shrink-0 mt-0.5"
                      style={{ backgroundColor: theme.keselamatanHeaderBg }}
                    >
                      <Check className="w-2.5 h-2.5" strokeWidth={3} />
                    </span>
                    <EditableText
                      multiline
                      value={item}
                      enabled={canInlineEdit}
                      className="flex-1"
                      onCommit={(v) =>
                        onUpdateRph?.((p) => ({
                          ...p,
                          keselamatan: p.keselamatan.map((it, idx) => (idx === i ? v : it)),
                        }))
                      }
                    />
                  </li>
                ))}
              </ul>
              <div className="flex justify-end">
                <div
                  className="rounded-lg px-2.5 py-1 font-display font-bold text-[9.5px]"
                  style={{
                    backgroundColor: '#fef3c7',
                    color: '#92400e',
                    border: '1px solid #f59e0b',
                  }}
                >
                  <EditableText
                    value={rph.lencanaKeselamatan}
                    enabled={canInlineEdit}
                    onCommit={(v) => onUpdateRph?.((p) => ({ ...p, lencanaKeselamatan: v }))}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 9. Refleksi Guru */}
          <div
            onClick={() => onSelectSection('refleksi')}
            className={`col-span-4 ${cardRadius} overflow-hidden shadow-sm flex flex-col ${sectionRing('refleksi')}`}
            style={{ backgroundColor: '#ffffff', border: cardBorderStyle }}
          >
            <div
              className="px-3 py-1.5 text-white font-display font-bold text-[11.5px] flex items-center gap-2 uppercase tracking-wide"
              style={{ backgroundColor: theme.refleksiHeaderBg }}
            >
              <ClipboardCheck className="w-4 h-4 shrink-0" />
              <span>9. Refleksi Guru</span>
            </div>
            <div className="p-2.5 text-[10px] leading-snug space-y-1 flex-1">
              <div className="flex justify-between gap-2">
                <span className="font-medium text-slate-700">Bilangan murid hadir</span>
                <span className="font-mono text-slate-800 tabular-nums">
                  :{' '}
                  <EditableText
                    value={
                      rph.modRefleksi === 'draf' && rph.refleksiGuru.bilanganHadir
                        ? rph.refleksiGuru.bilanganHadir
                        : '______'
                    }
                    enabled={canInlineEdit}
                    allowEmpty
                    onCommit={(v) => {
                      const clean = v.replace(/_/g, '').trim();
                      onUpdateRph?.((p) => ({
                        ...p,
                        modRefleksi: clean ? 'draf' : p.modRefleksi,
                        refleksiGuru: { ...p.refleksiGuru, bilanganHadir: clean },
                      }));
                    }}
                  />{' '}
                  orang
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-medium text-slate-700">Murid capai objektif</span>
                <span className="font-mono text-slate-800 tabular-nums">
                  :{' '}
                  <EditableText
                    value={
                      rph.modRefleksi === 'draf' && rph.refleksiGuru.capaiObjektif
                        ? rph.refleksiGuru.capaiObjektif
                        : '______'
                    }
                    enabled={canInlineEdit}
                    allowEmpty
                    onCommit={(v) => {
                      const clean = v.replace(/_/g, '').trim();
                      onUpdateRph?.((p) => ({
                        ...p,
                        modRefleksi: clean ? 'draf' : p.modRefleksi,
                        refleksiGuru: { ...p.refleksiGuru, capaiObjektif: clean },
                      }));
                    }}
                  />{' '}
                  orang
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-medium text-slate-700">Murid belum capai objektif</span>
                <span className="font-mono text-slate-800 tabular-nums">
                  :{' '}
                  <EditableText
                    value={
                      rph.modRefleksi === 'draf' && rph.refleksiGuru.belumCapai
                        ? rph.refleksiGuru.belumCapai
                        : '______'
                    }
                    enabled={canInlineEdit}
                    allowEmpty
                    onCommit={(v) => {
                      const clean = v.replace(/_/g, '').trim();
                      onUpdateRph?.((p) => ({
                        ...p,
                        modRefleksi: clean ? 'draf' : p.modRefleksi,
                        refleksiGuru: { ...p.refleksiGuru, belumCapai: clean },
                      }));
                    }}
                  />{' '}
                  orang
                </span>
              </div>
              <div className="pt-1 border-t border-slate-100">
                <span className="font-semibold text-slate-800">Kekuatan PdP: </span>
                <EditableText
                  value={
                    rph.modRefleksi === 'draf' && rph.refleksiGuru.kekuatan
                      ? rph.refleksiGuru.kekuatan
                      : '___________________________'
                  }
                  enabled={canInlineEdit}
                  allowEmpty
                  className="text-slate-600"
                  onCommit={(v) => {
                    const clean = v.replace(/^_+$/, '').trim();
                    onUpdateRph?.((p) => ({
                      ...p,
                      modRefleksi: clean ? 'draf' : p.modRefleksi,
                      refleksiGuru: { ...p.refleksiGuru, kekuatan: clean },
                    }));
                  }}
                />
              </div>
              <div>
                <span className="font-semibold text-slate-800">Masalah / kekangan: </span>
                <EditableText
                  value={
                    rph.modRefleksi === 'draf' && rph.refleksiGuru.kekangan
                      ? rph.refleksiGuru.kekangan
                      : '______________________'
                  }
                  enabled={canInlineEdit}
                  allowEmpty
                  className="text-slate-600"
                  onCommit={(v) => {
                    const clean = v.replace(/^_+$/, '').trim();
                    onUpdateRph?.((p) => ({
                      ...p,
                      modRefleksi: clean ? 'draf' : p.modRefleksi,
                      refleksiGuru: { ...p.refleksiGuru, kekangan: clean },
                    }));
                  }}
                />
              </div>
              <div
                className="mt-1 rounded-lg p-1.5"
                style={{ backgroundColor: '#eef2ff', border: '1px solid #c7d2fe' }}
              >
                <div className="font-bold text-indigo-900">Cadangan penambahbaikan:</div>
                <EditableText
                  as="div"
                  multiline
                  value={
                    rph.modRefleksi === 'draf' && rph.refleksiGuru.cadanganPenambahbaikan
                      ? rph.refleksiGuru.cadanganPenambahbaikan
                      : '____________________________________________________'
                  }
                  enabled={canInlineEdit}
                  allowEmpty
                  className="text-slate-700"
                  onCommit={(v) => {
                    const clean = v.replace(/^_+$/, '').trim();
                    onUpdateRph?.((p) => ({
                      ...p,
                      modRefleksi: clean ? 'draf' : p.modRefleksi,
                      refleksiGuru: { ...p.refleksiGuru, cadanganPenambahbaikan: clean },
                    }));
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* FOOTER BERTEMA */}
        <div
          className="rounded-2xl px-4 py-2.5 flex items-center justify-between gap-4 shadow-sm"
          style={{ backgroundColor: theme.footerBg }}
        >
          <div
            className="flex-1 rounded-xl px-4 py-1.5 text-center font-display font-extrabold text-[12.5px] shadow-xs"
            style={{ backgroundColor: theme.footerBannerBg, color: '#0f172a' }}
          >
            <EditableText
              as="div"
              value={rph.sloganFooter}
              enabled={canInlineEdit}
              onCommit={(v) => onUpdateRph?.((p) => ({ ...p, sloganFooter: v }))}
            />
          </div>
          <div
            className="rounded-xl px-3 py-1.5 text-white font-display font-bold text-[10px] text-center max-w-[230px] leading-tight shrink-0"
            style={{ backgroundColor: theme.footerBadgeBg }}
          >
            <EditableText
              as="div"
              value={rph.lencanaFooter}
              enabled={canInlineEdit}
              onCommit={(v) => onUpdateRph?.((p) => ({ ...p, lencanaFooter: v }))}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
