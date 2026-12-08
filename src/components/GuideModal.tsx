import React from 'react';
import { X } from 'lucide-react';

interface GuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 no-print">
      <div className="w-full max-w-xl rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-bold text-slate-900">
            Panduan Penggunaan RPH Studio
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-sm text-slate-700 leading-relaxed">
          <div className="space-y-1">
            <h3 className="font-display font-bold text-slate-900">
              1. Masukkan Maklumat Asas & DSKP
            </h3>
            <p className="text-xs text-slate-600">
              Pilih aliran kurikulum (KSSR, KSSM, KSSRPK atau KSSMPK), taip mata pelajaran, tempoh kelas, dan tampal pernyataan Standard Kandungan serta Standard Pembelajaran daripada DSKP.
            </p>
          </div>

          <div className="space-y-1">
            <h3 className="font-display font-bold text-slate-900">
              2. Jana & Semak Ketekalan Pedagogi
            </h3>
            <p className="text-xs text-slate-600">
              AI akan menjana 9 seksyen RPH lengkap secara automatik. Gunakan tab Audit untuk memastikan jumlah minit langkah PdP sepadan dengan tempoh kelas, BBM digunakan dalam aktiviti, dan Nilai Tambah disepadukan.
            </p>
          </div>

          <div className="space-y-1">
            <h3 className="font-display font-bold text-slate-900">
              3. Sunting Terus & Jana Ilustrasi Vektor
            </h3>
            <p className="text-xs text-slate-600">
              Klik mana-mana kotak pada poster infografik untuk menyunting teks, masa, gelembung dialog, menukar ikon subjek terbina, memuat naik gambar sendiri, atau menjana ilustrasi vektor SVG AI mengikut topik aktiviti.
            </p>
          </div>

          <div className="space-y-1">
            <h3 className="font-display font-bold text-slate-900">
              4. Simpan Automatik & Eksport PNG / PDF A4
            </h3>
            <p className="text-xs text-slate-600">
              Semua perubahan disimpan secara automatik di dalam pelayar anda tanpa perlu log masuk. Anda boleh memuat turun poster sebagai imej PNG beresolusi tinggi, fail PDF bersaiz A4, atau mencetak terus.
            </p>
          </div>
        </div>

        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            Tutup Panduan
          </button>
        </div>
      </div>
    </div>
  );
};
