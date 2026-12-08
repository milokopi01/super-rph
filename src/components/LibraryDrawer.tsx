import React, { useMemo, useState } from 'react';
import { Copy, Download, FolderOpen, Search, Trash2, Upload, X } from 'lucide-react';
import { CurriculumStream, RphDocument } from '../types/rph';

interface LibraryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  savedRphs: RphDocument[];
  activeRphId: string;
  onSelectRph: (rph: RphDocument) => void;
  onDuplicateRph: (rph: RphDocument) => void;
  onDeleteRph: (id: string) => void;
  onImportRphs: (docs: RphDocument[]) => void;
}

export const LibraryDrawer: React.FC<LibraryDrawerProps> = ({
  isOpen,
  onClose,
  savedRphs,
  activeRphId,
  onSelectRph,
  onDuplicateRph,
  onDeleteRph,
  onImportRphs,
}) => {
  const [query, setQuery] = useState('');
  const [streamFilter, setStreamFilter] = useState<'SEMUA' | CurriculumStream>('SEMUA');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return savedRphs.filter((item) => {
      const matchStream = streamFilter === 'SEMUA' || item.aliran === streamFilter;
      const matchText =
        !q ||
        item.mataPelajaran.toLowerCase().includes(q) ||
        item.tajuk.toLowerCase().includes(q) ||
        item.tahunTingkatan.toLowerCase().includes(q) ||
        item.standardPembelajaran.toLowerCase().includes(q);
      return matchStream && matchText;
    });
  }, [savedRphs, query, streamFilter]);

  if (!isOpen) return null;

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(savedRphs, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pustaka-rph-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '[]'));
        if (Array.isArray(parsed)) {
          onImportRphs(parsed.filter((d) => d && d.id && d.mataPelajaran && Array.isArray(d.langkahPdP)));
        }
      } catch {
        // Ignore invalid JSON file
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px] no-print">
      <div className="w-full max-w-lg bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Pustaka RPH Tersimpan
            </h2>
            <p className="text-xs text-slate-500">
              Disimpan automatik di dalam pelayar anda ({savedRphs.length} rekod)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 border-b border-slate-200 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari subjek, tajuk atau DSKP..."
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['SEMUA', 'KSSR', 'KSSM', 'KSSRPK', 'KSSMPK'] as const).map((stream) => (
              <button
                key={stream}
                type="button"
                onClick={() => setStreamFilter(stream)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  streamFilter === stream
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {stream === 'SEMUA' ? 'Semua' : stream}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Tiada rekod RPH sepadan ditemui. Jana RPH baharu melalui panel DSKP untuk menyimpannya di sini.
            </div>
          ) : (
            filtered.map((item) => {
              const isActive = item.id === activeRphId;
              return (
                <div
                  key={item.id}
                  className={`p-4 transition-colors ${isActive ? 'bg-sky-50/70' : 'hover:bg-slate-50'}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-xs text-slate-500 flex items-center gap-1.5 flex-wrap tabular-nums">
                        <span className="font-semibold text-sky-700">{item.aliran}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.mataPelajaran}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.tahunTingkatan}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.tempohMinit} minit</span>
                      </div>
                      <h3 className="font-display text-sm font-bold text-slate-900 truncate">
                        {item.tajuk}
                      </h3>
                      <p className="text-xs text-slate-600 line-clamp-2">
                        {item.standardPembelajaran}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectRph(item);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>{isActive ? 'Sedang Dibuka' : 'Buka'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateRph(item)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Duplikat</span>
                    </button>
                    {savedRphs.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteRph(item.id)}
                        className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Sandaran JSON</span>
          </button>
          <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer whitespace-nowrap">
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON</span>
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => handleImportJson(e.target.files?.[0])}
            />
          </label>
        </div>
      </div>
    </div>
  );
};
