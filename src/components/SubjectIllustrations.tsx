import React from 'react';
import {
  BookOpen,
  CircleDot,
  Cone,
  FileImage,
  FlaskConical,
  Megaphone,
  Pencil,
  PieChart,
  Ruler,
  Shapes,
  Tablet,
  Volume2,
} from 'lucide-react';
import { BbmVisualCard, BuiltinIllustrationKey, StepIllustration } from '../types/rph';

export const BUILTIN_ILLUSTRATION_LABELS: { key: BuiltinIllustrationKey; label: string }[] = [
  { key: 'pj-mascot', label: 'Maskot Sukan & Cergas' },
  { key: 'pj-warmup', label: 'Set Induksi & Pemanasan' },
  { key: 'pj-pass', label: 'Hantaran Dua Tangan' },
  { key: 'pj-team', label: 'Aktiviti Berpasangan / Kumpulan' },
  { key: 'pj-cooldown', label: 'Penyejukan Badan & Refleksi' },
  { key: 'sains-lab', label: 'Eksperimen Makmal Sains' },
  { key: 'sains-plant', label: 'Alam Sekitar & Tumbuhan' },
  { key: 'math-blocks', label: 'Pengiraan & Bongkah Matematik' },
  { key: 'math-chart', label: 'Graf & Penyelesaian Masalah' },
  { label: 'Membaca & Pemahaman', key: 'bahasa-book' },
  { key: 'bahasa-group', label: 'Perbincangan Kumpulan PAK21' },
  { key: 'pkhas-care', label: 'Bimbingan Mesra MBPK' },
  { key: 'seni-palette', label: 'Kreativiti & Seni Visual' },
  { key: 'umum-teacher', label: 'Penerangan Guru di Papan' },
  { key: 'umum-students', label: 'Murid Aktif di Kelas' },
  { key: 'umum-reflect', label: 'Rumusan & Soal Jawab' },
];

export const BuiltinSvgArtwork: React.FC<{ artKey: BuiltinIllustrationKey; className?: string }> = ({
  artKey,
  className = 'w-full h-full',
}) => {
  switch (artKey) {
    case 'pj-mascot':
      return (
        <svg viewBox="0 0 200 180" className={className} xmlns="http://www.w3.org/2000/svg">
          <rect x="8" y="8" width="184" height="164" rx="20" fill="#dcfce7" />
          <circle cx="152" cy="42" r="22" fill="#fde047" />
          <path d="M10 142 Q65 124 190 144 L190 172 L10 172 Z" fill="#4ade80" />
          {/* Murid ceria */}
          <circle cx="88" cy="58" r="22" fill="#fed7aa" stroke="#1e293b" strokeWidth="2.5" />
          <path d="M66 52 Q88 30 110 52 Q105 38 88 36 Q71 38 66 52 Z" fill="#1e293b" />
          <circle cx="81" cy="58" r="2.6" fill="#0f172a" />
          <circle cx="95" cy="58" r="2.6" fill="#0f172a" />
          <path d="M82 67 Q88 73 94 67" fill="none" stroke="#9a3412" strokeWidth="2.5" strokeLinecap="round" />
          {/* Jersi */}
          <path d="M64 82 L112 82 L118 122 L58 122 Z" fill="#0284c7" stroke="#1e293b" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M76 82 L88 94 L100 82" fill="#fde047" stroke="#1e293b" strokeWidth="2" />
          {/* Lengan memegang bola */}
          <path d="M62 86 L42 104" stroke="#fed7aa" strokeWidth="10" strokeLinecap="round" />
          <path d="M114 86 L136 98" stroke="#fed7aa" strokeWidth="10" strokeLinecap="round" />
          {/* Kaki */}
          <rect x="72" y="122" width="13" height="24" rx="4" fill="#1e293b" />
          <rect x="91" y="122" width="13" height="24" rx="4" fill="#1e293b" />
          {/* Bola span */}
          <circle cx="144" cy="108" r="20" fill="#fb923c" stroke="#1e293b" strokeWidth="2.5" />
          <path d="M128 102 Q144 114 160 102" fill="none" stroke="#fff7ed" strokeWidth="2.5" />
          <path d="M144 88 L144 128" stroke="#fff7ed" strokeWidth="2" />
        </svg>
      );

    case 'pj-warmup':
      return (
        <svg viewBox="0 0 240 150" className={className} xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="232" height="142" rx="16" fill="#fff1f2" />
          <path d="M4 118 L236 118 L236 146 L4 146 Z" fill="#bbf7d0" />
          {/* Kon keselamatan */}
          <polygon points="34,126 46,96 58,126" fill="#f97316" stroke="#1e293b" strokeWidth="2" />
          <rect x="30" y="124" width="32" height="6" rx="2" fill="#ea580c" stroke="#1e293b" strokeWidth="1.8" />
          {/* Murid angkat tangan regangan */}
          <circle cx="115" cy="46" r="16" fill="#fed7aa" stroke="#1e293b" strokeWidth="2.2" />
          <path d="M99 42 Q115 26 131 42" fill="#1e293b" />
          <circle cx="110" cy="47" r="2" fill="#0f172a" />
          <circle cx="120" cy="47" r="2" fill="#0f172a" />
          <path d="M111 53 Q115 57 119 53" fill="none" stroke="#9a3412" strokeWidth="2" strokeLinecap="round" />
          <path d="M100 64 L130 64 L134 98 L96 98 Z" fill="#e11d48" stroke="#1e293b" strokeWidth="2.2" />
          <path d="M100 68 L80 42" stroke="#fed7aa" strokeWidth="8" strokeLinecap="round" />
          <path d="M130 68 L150 42" stroke="#fed7aa" strokeWidth="8" strokeLinecap="round" />
          <rect x="103" y="98" width="9" height="22" rx="3" fill="#1e293b" />
          <rect x="118" y="98" width="9" height="22" rx="3" fill="#1e293b" />
          {/* Bola lembut di sebelah */}
          <circle cx="192" cy="110" r="18" fill="#38bdf8" stroke="#1e293b" strokeWidth="2.2" />
          <path d="M178 104 Q192 115 206 104" fill="none" stroke="#ffffff" strokeWidth="2" />
        </svg>
      );

    case 'pj-pass':
      return (
        <svg viewBox="0 0 240 150" className={className} xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="232" height="142" rx="16" fill="#eff6ff" />
          <path d="M4 116 L236 116 L236 146 L4 146 Z" fill="#86efac" />
          {/* Murid 1 menolak bola dua tangan */}
          <circle cx="58" cy="48" r="15" fill="#fed7aa" stroke="#1e293b" strokeWidth="2" />
          <path d="M43 44 Q58 29 73 44" fill="#1e293b" />
          <rect x="45" y="65" width="26" height="32" rx="6" fill="#0284c7" stroke="#1e293b" strokeWidth="2" />
          <path d="M70 74 L94 74" stroke="#fed7aa" strokeWidth="8" strokeLinecap="round" />
          <rect x="48" y="97" width="8" height="22" rx="3" fill="#1e293b" />
          <rect x="60" y="97" width="8" height="22" rx="3" fill="#1e293b" />
          {/* Bola di udara + anak panah */}
          <circle cx="122" cy="72" r="15" fill="#fb923c" stroke="#1e293b" strokeWidth="2" />
          <path d="M98 54 L142 54" stroke="#0369a1" strokeWidth="2.5" strokeDasharray="5 4" />
          <polygon points="142,49 152,54 142,59" fill="#0369a1" />
          {/* Murid 2 bersedia menyambut dengan dua tangan */}
          <circle cx="184" cy="48" r="15" fill="#fed7aa" stroke="#1e293b" strokeWidth="2" />
          <path d="M169 44 Q184 29 199 44" fill="#334155" />
          <rect x="171" y="65" width="26" height="32" rx="6" fill="#16a34a" stroke="#1e293b" strokeWidth="2" />
          <path d="M172 74 L148 74" stroke="#fed7aa" strokeWidth="8" strokeLinecap="round" />
          <rect x="174" y="97" width="8" height="22" rx="3" fill="#1e293b" />
          <rect x="186" y="97" width="8" height="22" rx="3" fill="#1e293b" />
        </svg>
      );

    case 'pj-team':
      return (
        <svg viewBox="0 0 240 150" className={className} xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="232" height="142" rx="16" fill="#f0fdf4" />
          <ellipse cx="120" cy="116" rx="92" ry="22" fill="#86efac" stroke="#16a34a" strokeWidth="2" />
          {/* Gelung sasaran di tengah */}
          <ellipse cx="120" cy="114" rx="28" ry="10" fill="none" stroke="#e11d48" strokeWidth="4" />
          {/* Kon kiri & kanan */}
          <polygon points="28,120 36,96 44,120" fill="#f97316" stroke="#1e293b" strokeWidth="1.8" />
          <polygon points="196,120 204,96 212,120" fill="#f97316" stroke="#1e293b" strokeWidth="1.8" />
          {/* Tiga rakan */}
          <circle cx="68" cy="52" r="13" fill="#fed7aa" stroke="#1e293b" strokeWidth="2" />
          <rect x="57" y="67" width="22" height="28" rx="5" fill="#2563eb" stroke="#1e293b" strokeWidth="2" />
          <circle cx="172" cy="52" r="13" fill="#fed7aa" stroke="#1e293b" strokeWidth="2" />
          <rect x="161" y="67" width="22" height="28" rx="5" fill="#ea580c" stroke="#1e293b" strokeWidth="2" />
          {/* Bola jatuh ke sasaran */}
          <circle cx="120" cy="84" r="14" fill="#facc15" stroke="#1e293b" strokeWidth="2" />
          <path d="M84 74 Q102 62 114 74" fill="none" stroke="#0284c7" strokeWidth="2.2" strokeDasharray="4 3" />
        </svg>
      );

    case 'pj-cooldown':
      return (
        <svg viewBox="0 0 240 150" className={className} xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="232" height="142" rx="16" fill="#fffbeb" />
          <path d="M4 118 L236 118 L236 146 L4 146 Z" fill="#bbf7d0" />
          {/* Guru membimbing penyejukan badan */}
          <circle cx="88" cy="42" r="16" fill="#fed7aa" stroke="#1e293b" strokeWidth="2" />
          <path d="M72 38 Q88 23 104 38" fill="#1e293b" />
          <rect x="72" y="60" width="32" height="38" rx="7" fill="#0284c7" stroke="#1e293b" strokeWidth="2" />
          <path d="M72 68 L54 88" stroke="#fed7aa" strokeWidth="8" strokeLinecap="round" />
          <path d="M104 68 L122 88" stroke="#fed7aa" strokeWidth="8" strokeLinecap="round" />
          {/* Murid ikut tarik nafas */}
          <circle cx="158" cy="54" r="14" fill="#fed7aa" stroke="#1e293b" strokeWidth="2" />
          <rect x="145" y="70" width="26" height="30" rx="6" fill="#16a34a" stroke="#1e293b" strokeWidth="2" />
          <path d="M145 76 L130 92" stroke="#fed7aa" strokeWidth="7" strokeLinecap="round" />
          <path d="M171 76 L186 92" stroke="#fed7aa" strokeWidth="7" strokeLinecap="round" />
          {/* Garis angin segar */}
          <path d="M192 42 Q208 36 216 44" fill="none" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
          <path d="M196 54 Q212 48 220 56" fill="none" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'sains-lab':
      return (
        <svg viewBox="0 0 240 150" className={className} xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="232" height="142" rx="16" fill="#ecfeff" />
          <rect x="24" y="114" width="192" height="14" rx="4" fill="#cbd5e1" stroke="#1e293b" strokeWidth="2" />
          {/* Kelalang kon */}
          <polygon points="78,114 96,62 112,62 130,114" fill="#a5f3fc" stroke="#1e293b" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="84,112 91,92 117,92 124,112" fill="#06b6d4" />
          <rect x="93" y="46" width="22" height="16" rx="2" fill="#e0f2fe" stroke="#1e293b" strokeWidth="2" />
          <circle cx="100" cy="36" r="5" fill="#67e8f9" />
          <circle cx="112" cy="26" r="4" fill="#67e8f9" />
          {/* Kanta pembesar */}
          <circle cx="164" cy="70" r="22" fill="#fef08a" fillOpacity="0.65" stroke="#1e293b" strokeWidth="3" />
          <line x1="180" y1="86" x2="200" y2="108" stroke="#92400e" strokeWidth="7" strokeLinecap="round" />
        </svg>
      );

    case 'sains-plant':
      return (
        <svg viewBox="0 0 240 150" className={className} xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="232" height="142" rx="16" fill="#f0fdf4" />
          {/* Matahari */}
          <circle cx="48" cy="38" r="20" fill="#fde047" stroke="#eab308" strokeWidth="2" />
          {/* Pasu & tumbuhan */}
          <polygon points="96,112 144,112 138,140 102,140" fill="#ea580c" stroke="#1e293b" strokeWidth="2.2" />
          <line x1="120" y1="112" x2="120" y2="52" stroke="#15803d" strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="96" cy="76" rx="22" ry="11" transform="rotate(-20 96 76)" fill="#4ade80" stroke="#1e293b" strokeWidth="2" />
          <ellipse cx="144" cy="72" rx="22" ry="11" transform="rotate(20 144 72)" fill="#22c55e" stroke="#1e293b" strokeWidth="2" />
          <circle cx="120" cy="44" r="14" fill="#facc15" stroke="#1e293b" strokeWidth="2" />
          {/* Titik air */}
          <path d="M188 46 Q198 62 188 70 Q178 62 188 46 Z" fill="#38bdf8" stroke="#0284c7" strokeWidth="2" />
        </svg>
      );

    case 'math-blocks':
      return (
        <svg viewBox="0 0 240 150" className={className} xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="232" height="142" rx="16" fill="#eff6ff" />
          <rect x="34" y="72" width="44" height="44" rx="8" fill="#3b82f6" stroke="#1e293b" strokeWidth="2.5" />
          <text x="56" y="101" textAnchor="middle" fill="#ffffff" fontSize="22" fontWeight="bold">+</text>
          <rect x="94" y="44" width="44" height="44" rx="8" fill="#f97316" stroke="#1e293b" strokeWidth="2.5" />
          <text x="116" y="73" textAnchor="middle" fill="#ffffff" fontSize="22" fontWeight="bold">=</text>
          <polygon points="182,42 214,114 150,114" fill="#eab308" stroke="#1e293b" strokeWidth="2.5" strokeLinejoin="round" />
          <text x="182" y="98" textAnchor="middle" fill="#1e293b" fontSize="20" fontWeight="bold">x</text>
        </svg>
      );

    case 'math-chart':
      return (
        <svg viewBox="0 0 240 150" className={className} xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="232" height="142" rx="16" fill="#eef2ff" />
          <rect x="34" y="24" width="172" height="104" rx="10" fill="#ffffff" stroke="#1e293b" strokeWidth="2.2" />
          <rect x="56" y="78" width="24" height="36" rx="4" fill="#38bdf8" />
          <rect x="94" y="56" width="24" height="58" rx="4" fill="#4f46e5" />
          <rect x="132" y="42" width="24" height="72" rx="4" fill="#f97316" />
          <circle cx="182" cy="64" r="14" fill="#22c55e" stroke="#1e293b" strokeWidth="2" />
        </svg>
      );

    case 'bahasa-book':
      return (
        <svg viewBox="0 0 240 150" className={className} xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="232" height="142" rx="16" fill="#fefce8" />
          {/* Buku terbuka */}
          <path d="M36 40 Q78 32 120 46 Q162 32 204 40 L204 118 Q162 110 120 124 Q78 110 36 118 Z" fill="#ffffff" stroke="#1e293b" strokeWidth="2.5" />
          <line x1="120" y1="46" x2="120" y2="124" stroke="#1e293b" strokeWidth="2.5" />
          <line x1="54" y1="62" x2="104" y2="66" stroke="#3b82f6" strokeWidth="4" strokeLinecap="round" />
          <line x1="54" y1="78" x2="104" y2="82" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
          <line x1="54" y1="94" x2="96" y2="98" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
          <line x1="136" y1="66" x2="186" y2="62" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
          <line x1="136" y1="82" x2="186" y2="78" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
          <circle cx="176" cy="100" r="12" fill="#fbbf24" stroke="#1e293b" strokeWidth="2" />
        </svg>
      );

    case 'bahasa-group':
      return (
        <svg viewBox="0 0 240 150" className={className} xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="232" height="142" rx="16" fill="#eff6ff" />
          <rect x="64" y="22" width="112" height="36" rx="12" fill="#fde047" stroke="#1e293b" strokeWidth="2" />
          <text x="120" y="45" textAnchor="middle" fill="#1e293b" fontSize="14" fontWeight="bold">Bincang!</text>
          <circle cx="72" cy="86" r="16" fill="#fed7aa" stroke="#1e293b" strokeWidth="2" />
          <rect x="54" y="104" width="36" height="32" rx="8" fill="#2563eb" stroke="#1e293b" strokeWidth="2" />
          <circle cx="168" cy="86" r="16" fill="#fed7aa" stroke="#1e293b" strokeWidth="2" />
          <rect x="150" y="104" width="36" height="32" rx="8" fill="#e11d48" stroke="#1e293b" strokeWidth="2" />
          <circle cx="120" cy="96" r="15" fill="#fed7aa" stroke="#1e293b" strokeWidth="2" />
          <rect x="103" y="113" width="34" height="25" rx="8" fill="#16a34a" stroke="#1e293b" strokeWidth="2" />
        </svg>
      );

    case 'pkhas-care':
      return (
        <svg viewBox="0 0 240 150" className={className} xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="232" height="142" rx="16" fill="#faf5ff" />
          <circle cx="88" cy="54" r="18" fill="#fed7aa" stroke="#1e293b" strokeWidth="2.2" />
          <rect x="68" y="74" width="40" height="44" rx="10" fill="#7c3aed" stroke="#1e293b" strokeWidth="2.2" />
          <circle cx="156" cy="64" r="15" fill="#fed7aa" stroke="#1e293b" strokeWidth="2.2" />
          <rect x="140" y="81" width="32" height="37" rx="8" fill="#0d9488" stroke="#1e293b" strokeWidth="2.2" />
          <path d="M112 42 C112 34 124 34 124 44 C124 34 136 34 136 42 C136 52 124 60 124 60 C124 60 112 52 112 42 Z" fill="#f43f5e" stroke="#1e293b" strokeWidth="1.8" />
        </svg>
      );

    case 'seni-palette':
      return (
        <svg viewBox="0 0 240 150" className={className} xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="232" height="142" rx="16" fill="#fff1f2" />
          <ellipse cx="116" cy="78" rx="64" ry="44" fill="#fde68a" stroke="#1e293b" strokeWidth="2.5" />
          <circle cx="84" cy="66" r="10" fill="#ef4444" />
          <circle cx="112" cy="54" r="10" fill="#3b82f6" />
          <circle cx="144" cy="62" r="10" fill="#22c55e" />
          <circle cx="148" cy="92" r="10" fill="#a855f7" />
          <circle cx="88" cy="94" r="9" fill="#ffffff" stroke="#1e293b" strokeWidth="2" />
          <line x1="164" y1="32" x2="202" y2="110" stroke="#92400e" strokeWidth="6" strokeLinecap="round" />
        </svg>
      );

    case 'umum-teacher':
      return (
        <svg viewBox="0 0 240 150" className={className} xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="232" height="142" rx="16" fill="#f0f9ff" />
          {/* Papan putih */}
          <rect x="86" y="20" width="128" height="82" rx="8" fill="#15803d" stroke="#92400e" strokeWidth="5" />
          <line x1="104" y1="44" x2="188" y2="44" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
          <line x1="104" y1="62" x2="168" y2="62" stroke="#fde047" strokeWidth="4" strokeLinecap="round" />
          <line x1="104" y1="80" x2="152" y2="80" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" />
          {/* Guru */}
          <circle cx="54" cy="54" r="16" fill="#fed7aa" stroke="#1e293b" strokeWidth="2" />
          <rect x="36" y="72" width="36" height="52" rx="8" fill="#0284c7" stroke="#1e293b" strokeWidth="2" />
          <line x1="72" y1="82" x2="108" y2="56" stroke="#1e293b" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'umum-students':
      return (
        <svg viewBox="0 0 240 150" className={className} xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="232" height="142" rx="16" fill="#f0fdf4" />
          <circle cx="68" cy="56" r="16" fill="#fed7aa" stroke="#1e293b" strokeWidth="2" />
          <rect x="50" y="74" width="36" height="44" rx="8" fill="#2563eb" stroke="#1e293b" strokeWidth="2" />
          <circle cx="122" cy="48" r="17" fill="#fed7aa" stroke="#1e293b" strokeWidth="2" />
          <rect x="103" y="67" width="38" height="51" rx="8" fill="#f59e0b" stroke="#1e293b" strokeWidth="2" />
          <circle cx="176" cy="56" r="16" fill="#fed7aa" stroke="#1e293b" strokeWidth="2" />
          <rect x="158" y="74" width="36" height="44" rx="8" fill="#16a34a" stroke="#1e293b" strokeWidth="2" />
        </svg>
      );

    case 'umum-reflect':
    default:
      return (
        <svg viewBox="0 0 240 150" className={className} xmlns="http://www.w3.org/2000/svg">
          <rect x="4" y="4" width="232" height="142" rx="16" fill="#fffbeb" />
          <circle cx="120" cy="58" r="24" fill="#fde047" stroke="#1e293b" strokeWidth="2.5" />
          <rect x="108" y="82" width="24" height="14" rx="4" fill="#94a3b8" stroke="#1e293b" strokeWidth="2" />
          <path d="M84 52 L64 44" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M156 52 L176 44" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M120 24 L120 12" stroke="#f59e0b" strokeWidth="3.5" strokeLinecap="round" />
          <polygon points="62,118 76,104 90,118 76,132" fill="#22c55e" />
          <circle cx="170" cy="116" r="12" fill="#3b82f6" />
        </svg>
      );
  }
};

export const IllustrationRenderer: React.FC<{
  illustration: StepIllustration;
  alt: string;
  className?: string;
}> = ({ illustration, alt, className = 'w-full h-full' }) => {
  if (illustration.mode === 'upload' && illustration.uploadedDataUrl) {
    return (
      <img
        src={illustration.uploadedDataUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        className={`${className} object-contain rounded-lg`}
      />
    );
  }

  if (illustration.mode === 'ai-svg' && illustration.customSvg) {
    return (
      <div
        className={className}
        aria-label={alt}
        dangerouslySetInnerHTML={{ __html: illustration.customSvg }}
      />
    );
  }

  return <BuiltinSvgArtwork artKey={illustration.builtinKey} className={className} />;
};

export const BbmCardIcon: React.FC<{ iconKey: BbmVisualCard['iconKey']; color: string }> = ({
  iconKey,
  color,
}) => {
  const props = { className: 'w-6 h-6', style: { color } };
  switch (iconKey) {
    case 'ball':
      return <CircleDot {...props} />;
    case 'cone':
      return <Cone {...props} />;
    case 'card':
      return <FileImage {...props} />;
    case 'whistle':
      return <Megaphone {...props} />;
    case 'beaker':
      return <FlaskConical {...props} />;
    case 'ruler':
      return <Ruler {...props} />;
    case 'tablet':
      return <Tablet {...props} />;
    case 'pencil':
      return <Pencil {...props} />;
    case 'chart':
      return <PieChart {...props} />;
    case 'blocks':
      return <Shapes {...props} />;
    case 'speaker':
      return <Volume2 {...props} />;
    case 'book':
    default:
      return <BookOpen {...props} />;
  }
};
