import { jsPDF } from 'jspdf';
import { POSTER_THEMES } from '../data/presets';
import { RphDocument } from '../types/rph';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [15, 23, 42];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function pdfSafeText(text: unknown): string {
  return String(text ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '-')
    .replace(/\u00B7/g, '|')
    .replace(/\u2192/g, '->')
    .replace(/\u2265/g, '>=')
    .replace(/\u2264/g, '<=')
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

function isLightHex(hex: string): boolean {
  const [r, g, b] = hexToRgb(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.72;
}

async function rasterizeSlotElement(el: HTMLElement | null): Promise<string | null> {
  if (!el) return null;

  const imgEl = el.querySelector('img');
  if (imgEl && imgEl.src) {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = imgEl.src;
      await new Promise<void>((resolve, reject) => {
        if (img.complete && img.naturalWidth > 0) return resolve();
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image load failed'));
      });
      const canvas = document.createElement('canvas');
      canvas.width = 600;
      canvas.height = 400;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const ratio = Math.min(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
      const w = img.naturalWidth * ratio;
      const h = img.naturalHeight * ratio;
      ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
      return canvas.toDataURL('image/png');
    } catch {
      return null;
    }
  }

  const svgEl = el.querySelector('svg');
  if (!svgEl) return null;

  try {
    const cloned = svgEl.cloneNode(true) as SVGSVGElement;
    if (!cloned.getAttribute('xmlns')) {
      cloned.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    }
    const vb = cloned.getAttribute('viewBox') || '0 0 240 160';
    const [, , vbW, vbH] = vb.split(/\s+/).map(Number);
    const targetW = 600;
    const targetH = vbW && vbH ? Math.round((targetW * vbH) / vbW) : 400;
    cloned.setAttribute('width', String(targetW));
    cloned.setAttribute('height', String(targetH));

    const serialized = new XMLSerializer().serializeToString(cloned);
    const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`;

    const img = new Image();
    img.src = svgDataUrl;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('SVG load failed'));
    });

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, targetW, targetH);
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

interface LayoutMetrics {
  headerH: number;
  row2H: number;
  row3H: number;
  row4H: number;
  row5H: number;
  footerH: number;
  gap: number;
  totalH: number;
}

export async function generateEditableVectorPdf(
  rph: RphDocument,
  posterContainer: HTMLElement | null
): Promise<Blob> {
  const theme = POSTER_THEMES[rph.temaWarna] || POSTER_THEMES['pj-ceria'];
  const layoutStyle = rph.gayaRekaan || 'poster-ceria';

  // Capture crisp PNG snapshots ONLY for the 5 illustration slots (everything else is vector + real text)
  const heroSlot = posterContainer?.querySelector<HTMLElement>('[data-illustration-slot="hero"]') ?? null;
  const heroImg = await rasterizeSlotElement(heroSlot);
  const stepImgs = await Promise.all(
    rph.langkahPdP.slice(0, 4).map((_, idx) => {
      const slot =
        posterContainer?.querySelector<HTMLElement>(`[data-illustration-slot="step-${idx}"]`) ?? null;
      return rasterizeSlotElement(slot);
    })
  );

  const pageW = 210;
  const pageH = 297;
  const margin = 4;
  const contentW = pageW - margin * 2; // 202mm
  const usableH = pageH - margin * 2; // 289mm

  const renderPass = (pdf: jsPDF, scale: number, draw: boolean): LayoutMetrics => {
    const gap = 2.4 * scale;
    const pad = 2.2 * scale;
    const headerBarH = 5.4 * scale;
    const radius = layoutStyle === 'korporat-kemas' ? 1.5 : 2.8;

    const fsTitle = 9.5 * scale;
    const fsHeader = 7.4 * scale;
    const fsBody = 6.7 * scale;
    const fsSmall = 6.1 * scale;
    const lhBody = 3.15 * scale;
    const lhSmall = 2.85 * scale;

    const setColor = (hex: string) => {
      const [r, g, b] = hexToRgb(hex);
      pdf.setTextColor(r, g, b);
    };
    const setFill = (hex: string) => {
      const [r, g, b] = hexToRgb(hex);
      pdf.setFillColor(r, g, b);
    };
    const setStroke = (hex: string, width = 0.3) => {
      const [r, g, b] = hexToRgb(hex);
      pdf.setDrawColor(r, g, b);
      pdf.setLineWidth(width);
    };

    const drawCardFrame = (x: number, y: number, w: number, h: number, bgHex = '#ffffff', borderHex = '#cbd5e1') => {
      if (!draw) return;
      setFill(bgHex);
      setStroke(borderHex, layoutStyle === 'korporat-kemas' ? 0.25 : 0.35);
      pdf.roundedRect(x, y, w, h, radius, radius, 'FD');
    };

    const drawCardHeader = (x: number, y: number, w: number, title: string, bgHex: string, rightText?: string) => {
      if (!draw) return;
      setFill(bgHex);
      pdf.roundedRect(x, y, w, headerBarH, radius, radius, 'F');
      // Square off bottom corners of header bar
      pdf.rect(x, y + headerBarH - 1.5, w, 1.5, 'F');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(fsHeader);
      setColor('#ffffff');
      pdf.text(pdfSafeText(title).toUpperCase(), x + pad + 0.5, y + headerBarH * 0.67);
      if (rightText) {
        pdf.setFontSize(fsSmall);
        pdf.text(pdfSafeText(rightText), x + w - pad - 0.5, y + headerBarH * 0.67, { align: 'right' });
      }
    };

    const drawCheckCircle = (cx: number, cy: number, r: number, bgHex: string) => {
      if (!draw) return;
      setFill(bgHex);
      pdf.circle(cx, cy, r, 'F');
      setStroke('#ffffff', 0.35);
      pdf.line(cx - r * 0.45, cy + r * 0.05, cx - r * 0.1, cy + r * 0.4);
      pdf.line(cx - r * 0.1, cy + r * 0.4, cx + r * 0.5, cy - r * 0.35);
    };

    const wrap = (text: string, maxWidth: number, fontSize: number, style: 'normal' | 'bold' = 'normal'): string[] => {
      pdf.setFont('helvetica', style);
      pdf.setFontSize(fontSize);
      return pdf.splitTextToSize(pdfSafeText(text), Math.max(10, maxWidth));
    };

    if (draw) {
      setFill(layoutStyle === 'korporat-kemas' ? '#ffffff' : theme.canvasBg);
      pdf.rect(0, 0, pageW, pageH, 'F');
      if (layoutStyle !== 'korporat-kemas') {
        setFill(theme.canvasGradientTop);
        pdf.rect(0, 0, pageW, 56, 'F');
      }
    }

    let cursorY = margin;

    // ==================== ROW 1: BANNER + MAKLUMAT + HERO ====================
    const colGap = 2.4 * scale;
    const c1W = (contentW - colGap * 2) * (4 / 12);
    const c2W = (contentW - colGap * 2) * (5 / 12);
    const c3W = (contentW - colGap * 2) * (3 / 12);

    // Measure Maklumat Pengajaran rows
    const labelW = 24 * scale;
    const valW = c2W - pad * 2 - labelW - 1;
    const maklumatPairs: [string, string, boolean][] = [
      ['Tajuk / Murid', `: ${rph.tajuk} (${rph.bilanganMurid})`, true],
      ['Std. Kandungan', `: ${rph.standardKandungan}`, false],
      ['Std. Pemb.', `: ${rph.standardPembelajaran}`, false],
      [rph.domainLabel1, `: ${rph.domainNilai1}`, false],
      [rph.domainLabel2, `: ${rph.domainNilai2}`, false],
      [rph.domainLabel3, `: ${rph.domainNilai3}`, false],
      ['Nilai Tambah', `: ${rph.nilaiTambah}`, true],
      ['Karakter', `: ${rph.pembentukanKarakter}`, false],
    ];
    let maklumatInnerH = headerBarH + pad * 2;
    const maklumatLines = maklumatPairs.map(([lbl, val, bold]) => {
      const lines = wrap(val, valW, fsSmall, bold ? 'bold' : 'normal');
      maklumatInnerH += lines.length * lhSmall + 0.7 * scale;
      return { lbl, lines, bold };
    });

    const subLines = wrap(`${rph.mataPelajaran}\n${rph.tahunTingkatan} | ${rph.aliran}`, c1W - pad * 3, fsHeader, 'bold');
    const metaLines = wrap(`${rph.tarikhPdP} | ${rph.masaPdP} | ${rph.tempohMinit} minit`, c1W - pad * 2, fsSmall, 'normal');
    const c1MinH = 18 * scale + subLines.length * lhBody + metaLines.length * lhSmall + 8.5 * scale;
    const heroSloganLines = wrap(rph.sloganHeader, c3W - pad * 2.5, fsSmall, 'bold');
    const c3MinH = 24 * scale + heroSloganLines.length * lhSmall + pad * 2;
    const headerH = Math.max(maklumatInnerH, c1MinH, c3MinH);

    if (draw) {
      // Col 1: Tajuk Utama
      drawCardFrame(margin, cursorY, c1W, headerH);
      const bannerH = 14.5 * scale;
      setFill(theme.bannerBg);
      pdf.roundedRect(margin + pad, cursorY + pad, c1W - pad * 2, bannerH, 2, 2, 'F');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(fsTitle);
      setColor('#ffffff');
      pdf.text('RANCANGAN', margin + c1W / 2, cursorY + pad + 4.4 * scale, { align: 'center' });
      pdf.text('PENGAJARAN HARIAN', margin + c1W / 2, cursorY + pad + 8.6 * scale, { align: 'center' });
      pdf.text('(RPH)', margin + c1W / 2, cursorY + pad + 12.8 * scale, { align: 'center' });

      const subBoxY = cursorY + pad + bannerH + 1.8 * scale;
      const subBoxH = subLines.length * lhBody + 3.2 * scale;
      setFill(theme.bannerSubBg);
      pdf.roundedRect(margin + pad, subBoxY, c1W - pad * 2, subBoxH, 1.5, 1.5, 'F');
      setColor(theme.bannerSubText);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(fsHeader);
      pdf.text(subLines, margin + c1W / 2, subBoxY + 3.4 * scale, { align: 'center', lineHeightFactor: 1.15 });

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(fsSmall);
      setColor('#475569');
      pdf.text(metaLines, margin + c1W / 2, subBoxY + subBoxH + 3.6 * scale, {
        align: 'center',
        lineHeightFactor: 1.15,
      });

      // Col 2: Maklumat Pengajaran
      const c2X = margin + c1W + colGap;
      drawCardFrame(c2X, cursorY, c2W, headerH);
      drawCardHeader(c2X, cursorY, c2W, 'Maklumat Pengajaran', theme.maklumatHeaderBg);
      let my = cursorY + headerBarH + pad + 2.2 * scale;
      maklumatLines.forEach(({ lbl, lines, bold }) => {
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(fsSmall);
        setColor('#1e293b');
        pdf.text(pdfSafeText(lbl), c2X + pad, my);
        pdf.setFont('helvetica', bold ? 'bold' : 'normal');
        setColor('#334155');
        pdf.text(lines, c2X + pad + labelW, my, { lineHeightFactor: 1.18 });
        my += lines.length * lhSmall + 0.7 * scale;
      });

      // Col 3: Hero Illustration + Slogan
      const c3X = c2X + c2W + colGap;
      drawCardFrame(c3X, cursorY, c3W, headerH);
      const heroSloganH = heroSloganLines.length * lhSmall + 2.6 * scale;
      const heroImgH = headerH - pad * 2.5 - heroSloganH;
      if (heroImg && heroImgH > 8) {
        pdf.addImage(heroImg, 'PNG', c3X + pad, cursorY + pad, c3W - pad * 2, heroImgH, undefined, 'FAST');
      }
      const sloganY = cursorY + headerH - pad - heroSloganH;
      setFill(theme.heroSloganBg);
      pdf.roundedRect(c3X + pad, sloganY, c3W - pad * 2, heroSloganH, 1.8, 1.8, 'F');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(fsSmall);
      setColor('#ffffff');
      pdf.text(heroSloganLines, c3X + c3W / 2, sloganY + 3.1 * scale, { align: 'center', lineHeightFactor: 1.15 });
    }

    cursorY += headerH + gap;

    // ==================== ROW 2: OBJEKTIF + KRITERIA + BBM ====================
    const r2ColW = (contentW - colGap * 2) / 3;
    const objIntro = wrap('Pada akhir pengajaran dan pembelajaran, murid dapat:', r2ColW - pad * 2, fsBody, 'bold');
    let objH = headerBarH + pad * 2 + objIntro.length * lhBody + 1.5 * scale;
    const objWrapped = rph.objektifPembelajaran.map((o) => {
      const lines = wrap(o, r2ColW - pad * 2 - 5.5 * scale, fsBody, 'normal');
      objH += lines.length * lhBody + 1.4 * scale;
      return lines;
    });

    const kriIntro = wrap('Murid dianggap berjaya apabila dapat:', r2ColW - pad * 2, fsBody, 'bold');
    let kriH = headerBarH + pad * 2 + kriIntro.length * lhBody + 1.5 * scale;
    const kriWrapped = rph.kriteriaKejayaan.map((k) => {
      const lines = wrap(k, r2ColW - pad * 2 - 5 * scale, fsBody, 'normal');
      kriH += lines.length * lhBody + 1.2 * scale;
      return lines;
    });

    let bbmH = headerBarH + pad * 2 + 10 * scale;
    const bbmWrapped = rph.bahanBantuMengajar.map((b) => {
      const lines = wrap(b, r2ColW - pad * 2 - 3.5 * scale, fsBody, 'normal');
      bbmH += lines.length * lhBody + 1 * scale;
      return lines;
    });

    const row2H = Math.max(objH, kriH, bbmH);

    if (draw) {
      // Objektif
      drawCardFrame(margin, cursorY, r2ColW, row2H);
      drawCardHeader(margin, cursorY, r2ColW, 'Objektif Pembelajaran', theme.objektifHeaderBg);
      let oy = cursorY + headerBarH + pad + 2.4 * scale;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(fsBody);
      setColor('#1e293b');
      pdf.text(objIntro, margin + pad, oy, { lineHeightFactor: 1.15 });
      oy += objIntro.length * lhBody + 1.4 * scale;
      objWrapped.forEach((lines, idx) => {
        setFill(theme.objektifAccent);
        pdf.circle(margin + pad + 1.9 * scale, oy - 0.9 * scale, 1.9 * scale, 'F');
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(fsSmall);
        setColor('#ffffff');
        pdf.text(String(idx + 1), margin + pad + 1.9 * scale, oy - 0.2 * scale, { align: 'center' });
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(fsBody);
        setColor('#334155');
        pdf.text(lines, margin + pad + 5 * scale, oy, { lineHeightFactor: 1.15 });
        oy += lines.length * lhBody + 1.4 * scale;
      });

      // Kriteria Kejayaan
      const kX = margin + r2ColW + colGap;
      drawCardFrame(kX, cursorY, r2ColW, row2H);
      drawCardHeader(kX, cursorY, r2ColW, 'Kriteria Kejayaan', theme.kriteriaHeaderBg);
      let ky = cursorY + headerBarH + pad + 2.4 * scale;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(fsBody);
      setColor('#1e293b');
      pdf.text(kriIntro, kX + pad, ky, { lineHeightFactor: 1.15 });
      ky += kriIntro.length * lhBody + 1.4 * scale;
      kriWrapped.forEach((lines) => {
        drawCheckCircle(kX + pad + 1.6 * scale, ky - 0.9 * scale, 1.6 * scale, theme.kriteriaAccent);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(fsBody);
        setColor('#334155');
        pdf.text(lines, kX + pad + 4.5 * scale, ky, { lineHeightFactor: 1.15 });
        ky += lines.length * lhBody + 1.2 * scale;
      });

      // BBM
      const bX = kX + r2ColW + colGap;
      drawCardFrame(bX, cursorY, r2ColW, row2H);
      drawCardHeader(bX, cursorY, r2ColW, 'Bahan Bantu Mengajar (BBM)', theme.bbmHeaderBg);
      let by = cursorY + headerBarH + pad + 2.4 * scale;
      bbmWrapped.forEach((lines) => {
        setFill(theme.bbmAccent);
        pdf.circle(bX + pad + 1 * scale, by - 0.9 * scale, 0.75 * scale, 'F');
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(fsBody);
        setColor('#334155');
        pdf.text(lines, bX + pad + 3 * scale, by, { lineHeightFactor: 1.15 });
        by += lines.length * lhBody + 0.9 * scale;
      });

      // 4 Kad BBM Visual di bawah
      const cards = rph.kadBbmVisual.slice(0, 4);
      const cardGap = 1.4 * scale;
      const cardW = (r2ColW - pad * 2 - cardGap * 3) / 4;
      const cardH = 7.4 * scale;
      const cardY = cursorY + row2H - pad - cardH;
      cards.forEach((card, ci) => {
        const cx = bX + pad + ci * (cardW + cardGap);
        setFill('#f8fafc');
        setStroke('#cbd5e1', 0.25);
        pdf.roundedRect(cx, cardY, cardW, cardH, 1.2, 1.2, 'FD');
        setFill(theme.bbmAccent);
        pdf.circle(cx + cardW / 2, cardY + 2.5 * scale, 1.1 * scale, 'F');
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(5.1 * scale);
        setColor('#1e293b');
        pdf.text(pdfSafeText(card.label).slice(0, 12), cx + cardW / 2, cardY + cardH - 1.5 * scale, {
          align: 'center',
        });
      });
    }

    cursorY += row2H + gap;

    // ==================== ROW 3: 4. ELEMEN PENGAJARAN & 5. PENILAIAN ====================
    const elW = (contentW - colGap) * (7 / 12);
    const penW = (contentW - colGap) * (5 / 12);

    const elLeftW = (elW - pad * 3) * 0.56;
    const elRightW = (elW - pad * 3) * 0.44;
    const elLblW = 20 * scale;
    const elPairs: [string, string][] = [
      ['Pendekatan', `: ${rph.elemenPengajaran.pendekatan}`],
      ['PAK21', `: ${rph.elemenPengajaran.pak21}`],
      ['EMK', `: ${rph.elemenPengajaran.emk}`],
      [rph.elemenPengajaran.kemahiranBerfikirLabel, `: ${rph.elemenPengajaran.kemahiranBerfikir}`],
    ];
    let elLeftH = headerBarH + pad * 2;
    const elLeftLines = elPairs.map(([lbl, val]) => {
      const lines = wrap(val, elLeftW - elLblW, fsSmall, 'normal');
      elLeftH += lines.length * lhSmall + 0.9 * scale;
      return { lbl, lines };
    });

    const nilaiLines = wrap(rph.elemenPengajaran.nilaiMurni, elRightW - 2, fsSmall, 'normal');
    const khasLines = wrap(rph.elemenPengajaran.elemenKhas, elRightW - 2, fsSmall, 'normal');
    const elRightH =
      headerBarH + pad * 2 + (nilaiLines.length + khasLines.length + 2) * lhSmall + 3 * scale;

    const penKaedah = wrap(`Kaedah: ${rph.penilaian.kaedah}`, penW - pad * 2, fsSmall, 'normal');
    const penInstrumen = wrap(`Instrumen: ${rph.penilaian.instrumen}`, penW - pad * 2, fsSmall, 'normal');
    let penH = headerBarH + pad * 2 + (penKaedah.length + penInstrumen.length + 1) * lhSmall + 2.5 * scale;
    const aspekWrapped = rph.penilaian.aspekDinilai.map((a) => {
      const lines = wrap(a, penW - pad * 2 - 3.5 * scale, fsSmall, 'normal');
      penH += lines.length * lhSmall + 0.7 * scale;
      return lines;
    });

    const row3H = Math.max(elLeftH, elRightH, penH);

    if (draw) {
      drawCardFrame(margin, cursorY, elW, row3H);
      drawCardHeader(margin, cursorY, elW, '4. Elemen Pengajaran', theme.elemenHeaderBg);
      let ely = cursorY + headerBarH + pad + 2.2 * scale;
      elLeftLines.forEach(({ lbl, lines }) => {
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(fsSmall);
        setColor('#1e293b');
        pdf.text(pdfSafeText(lbl), margin + pad, ely);
        pdf.setFont('helvetica', 'normal');
        setColor('#334155');
        pdf.text(lines, margin + pad + elLblW, ely, { lineHeightFactor: 1.15 });
        ely += lines.length * lhSmall + 0.9 * scale;
      });

      const rightX = margin + pad + elLeftW + pad;
      setStroke('#e2e8f0', 0.25);
      pdf.line(rightX - pad * 0.5, cursorY + headerBarH + pad, rightX - pad * 0.5, cursorY + row3H - pad);

      let ery = cursorY + headerBarH + pad + 2.2 * scale;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(fsSmall);
      setColor(theme.objektifAccent);
      pdf.text('Nilai Murni', rightX, ery);
      ery += lhSmall;
      pdf.setFont('helvetica', 'normal');
      setColor('#334155');
      pdf.text(nilaiLines, rightX, ery, { lineHeightFactor: 1.15 });
      ery += nilaiLines.length * lhSmall + 1.8 * scale;

      pdf.setFont('helvetica', 'bold');
      setColor(theme.bbmAccent);
      pdf.text(pdfSafeText(rph.elemenPengajaran.elemenKhasLabel), rightX, ery);
      ery += lhSmall;
      pdf.setFont('helvetica', 'normal');
      setColor('#334155');
      pdf.text(khasLines, rightX, ery, { lineHeightFactor: 1.15 });

      // 5. Penilaian
      const pX = margin + elW + colGap;
      drawCardFrame(pX, cursorY, penW, row3H);
      drawCardHeader(pX, cursorY, penW, '5. Penilaian / Pentaksiran', theme.penilaianHeaderBg);
      let py = cursorY + headerBarH + pad + 2.2 * scale;
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(fsSmall);
      setColor('#334155');
      pdf.text(penKaedah, pX + pad, py, { lineHeightFactor: 1.15 });
      py += penKaedah.length * lhSmall + 1 * scale;
      pdf.setFont('helvetica', 'bold');
      setColor('#1e293b');
      pdf.text('Aspek yang dinilai:', pX + pad, py);
      py += lhSmall;
      aspekWrapped.forEach((lines) => {
        setFill(theme.penilaianHeaderBg);
        pdf.circle(pX + pad + 1 * scale, py - 0.8 * scale, 0.65 * scale, 'F');
        pdf.setFont('helvetica', 'normal');
        setColor('#334155');
        pdf.text(lines, pX + pad + 2.8 * scale, py, { lineHeightFactor: 1.15 });
        py += lines.length * lhSmall + 0.6 * scale;
      });
      py += 0.5 * scale;
      pdf.text(penInstrumen, pX + pad, py, { lineHeightFactor: 1.15 });
    }

    cursorY += row3H + gap;

    // ==================== ROW 4: 6. LANGKAH PENGAJARAN DAN PEMBELAJARAN ====================
    const stepCardGap = 1.8 * scale;
    const stepColW = (contentW - pad * 2 - stepCardGap * 3) / 4;
    const stepImgH = 19.5 * scale;
    const stepHeaderH = 7.4 * scale;

    let maxStepH = 0;
    const stepData = rph.langkahPdP.slice(0, 4).map((step, idx) => {
      const prefix =
        layoutStyle === 'misi-gamifikasi'
          ? `MISI 0${idx + 1} | `
          : layoutStyle === 'kad-stesen'
            ? `STESEN 0${idx + 1} | `
            : '';
      const fasaLines = wrap(`${prefix}${step.fasa}`, stepColW - 2.5, fsSmall, 'bold');
      const aktLines = wrap(`Aktiviti: ${step.tajukAktiviti}`, stepColW - 3, fsSmall, 'bold');
      const itemsWrapped = step.langkah.map((l, li) =>
        wrap(`${li + 1}. ${l}`, stepColW - 3, fsSmall, 'normal')
      );
      const bubbleLines = wrap(step.gelembungDialog, stepColW - 4, fsSmall * 0.94, 'bold');

      let h = stepHeaderH + 2.2 * scale + aktLines.length * lhSmall + 1.2 * scale;
      itemsWrapped.forEach((lines) => {
        h += lines.length * lhSmall + 0.8 * scale;
      });
      const bubbleH = bubbleLines.length * (lhSmall * 0.94) + 2.4 * scale;
      h += bubbleH + stepImgH + 5 * scale;
      if (h > maxStepH) maxStepH = h;
      return { step, fasaLines, aktLines, itemsWrapped, bubbleLines, bubbleH };
    });

    const totalMinit = rph.langkahPdP.reduce((s, st) => s + (Number(st.minit) || 0), 0);
    const row4H = headerBarH + pad * 2 + maxStepH;

    if (draw) {
      drawCardFrame(margin, cursorY, contentW, row4H);
      drawCardHeader(
        margin,
        cursorY,
        contentW,
        '6. Langkah Pengajaran dan Pembelajaran',
        theme.langkahHeaderBg,
        `Jumlah: ${totalMinit} minit`
      );

      stepData.forEach((sd, idx) => {
        const sc = theme.stepColors[idx % 4];
        const sx = margin + pad + idx * (stepColW + stepCardGap);
        const sy = cursorY + headerBarH + pad;
        drawCardFrame(
          sx,
          sy,
          stepColW,
          maxStepH,
          layoutStyle === 'korporat-kemas' ? '#f8fafc' : sc.bg,
          sc.border
        );

        setFill(sc.headerBg);
        pdf.roundedRect(sx, sy, stepColW, stepHeaderH, 1.8, 1.8, 'F');
        pdf.rect(sx, sy + stepHeaderH - 1.5, stepColW, 1.5, 'F');
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(fsSmall);
        setColor(sc.text);
        pdf.text(sd.fasaLines, sx + stepColW / 2, sy + 2.8 * scale, { align: 'center', lineHeightFactor: 1.1 });
        pdf.setFontSize(fsSmall * 0.92);
        pdf.text(`(${sd.step.minit} minit)`, sx + stepColW / 2, sy + stepHeaderH - 1.2 * scale, {
          align: 'center',
        });

        let ty = sy + stepHeaderH + 2.8 * scale;
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(fsSmall);
        setColor('#0f172a');
        pdf.text(sd.aktLines, sx + 1.5, ty, { lineHeightFactor: 1.15 });
        ty += sd.aktLines.length * lhSmall + 1.2 * scale;

        pdf.setFont('helvetica', 'normal');
        setColor('#334155');
        sd.itemsWrapped.forEach((lines) => {
          pdf.text(lines, sx + 1.5, ty, { lineHeightFactor: 1.15 });
          ty += lines.length * lhSmall + 0.8 * scale;
        });

        const imgY = sy + maxStepH - 1.5 * scale - stepImgH;
        const bubbleY = imgY - 1.4 * scale - sd.bubbleH;
        setFill(sc.bubbleBg);
        pdf.roundedRect(sx + 1.4, bubbleY, stepColW - 2.8, sd.bubbleH, 1.6, 1.6, 'F');
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(fsSmall * 0.94);
        setColor(isLightHex(sc.bubbleBg) ? '#0f172a' : '#ffffff');
        pdf.text(sd.bubbleLines, sx + stepColW / 2, bubbleY + 2.5 * scale, {
          align: 'center',
          lineHeightFactor: 1.12,
        });

        const sImg = stepImgs[idx];
        if (sImg) {
          setFill('#ffffff');
          pdf.roundedRect(sx + 1.4, imgY, stepColW - 2.8, stepImgH, 1.4, 1.4, 'F');
          pdf.addImage(sImg, 'PNG', sx + 2, imgY + 0.6, stepColW - 4, stepImgH - 1.2, undefined, 'FAST');
        }
      });
    }

    cursorY += row4H + gap;

    // ==================== ROW 5: PEMULIHAN, KESELAMATAN, REFLEKSI ====================
    const r5ColW = (contentW - colGap * 2) / 3;
    const halfW = (r5ColW - pad * 3) / 2;

    let pemH = headerBarH + pad * 2 + lhSmall + 1 * scale;
    const pemLines = rph.pemulihan.map((p) => {
      const lines = wrap(p, halfW - 2.5, fsSmall, 'normal');
      pemH += lines.length * lhSmall + 0.7 * scale;
      return lines;
    });
    let pengH = headerBarH + pad * 2 + lhSmall + 1 * scale;
    const pengLines = rph.pengayaan.map((p) => {
      const lines = wrap(p, halfW - 2.5, fsSmall, 'normal');
      pengH += lines.length * lhSmall + 0.7 * scale;
      return lines;
    });

    let kesH = headerBarH + pad * 2 + 6 * scale;
    const kesLines = rph.keselamatan.map((k) => {
      const lines = wrap(k, r5ColW - pad * 2 - 4.5 * scale, fsSmall, 'normal');
      kesH += lines.length * lhSmall + 0.8 * scale;
      return lines;
    });

    const kek =
      rph.modRefleksi === 'draf' && rph.refleksiGuru.kekuatan
        ? rph.refleksiGuru.kekuatan
        : '_____________________';
    const kkn =
      rph.modRefleksi === 'draf' && rph.refleksiGuru.kekangan
        ? rph.refleksiGuru.kekangan
        : '_____________________';
    const kekLines = wrap(`Kekuatan PdP: ${kek}`, r5ColW - pad * 2, fsSmall, 'normal');
    const kknLines = wrap(`Kekangan: ${kkn}`, r5ColW - pad * 2, fsSmall, 'normal');
    const refCadangan =
      rph.modRefleksi === 'draf' && rph.refleksiGuru.cadanganPenambahbaikan
        ? rph.refleksiGuru.cadanganPenambahbaikan
        : '___________________________';
    const refCadLines = wrap(refCadangan, r5ColW - pad * 2 - 2.8, fsSmall, 'normal');
    const refH =
      headerBarH +
      pad * 2 +
      (4 + kekLines.length + kknLines.length + refCadLines.length) * lhSmall +
      6.5 * scale;

    const row5H = Math.max(pemH, pengH, kesH, refH);

    if (draw) {
      // 7. Pemulihan & Pengayaan
      drawCardFrame(margin, cursorY, r5ColW, row5H);
      drawCardHeader(margin, cursorY, r5ColW, '7. Pemulihan dan Pengayaan', theme.pemulihanHeaderBg);
      const halfStart = margin + pad;
      const rightHalfStart = halfStart + halfW + pad;
      setStroke('#e2e8f0', 0.25);
      pdf.line(rightHalfStart - pad * 0.5, cursorY + headerBarH + pad, rightHalfStart - pad * 0.5, cursorY + row5H - pad);

      let pmy = cursorY + headerBarH + pad + 2 * scale;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(fsSmall);
      setColor(theme.pengayaanAccent);
      pdf.text('Pemulihan', halfStart, pmy);
      pmy += lhSmall + 0.5 * scale;
      pemLines.forEach((lines) => {
        setFill(theme.pengayaanAccent);
        pdf.circle(halfStart + 0.8, pmy - 0.8 * scale, 0.55 * scale, 'F');
        pdf.setFont('helvetica', 'normal');
        setColor('#334155');
        pdf.text(lines, halfStart + 2.2, pmy, { lineHeightFactor: 1.15 });
        pmy += lines.length * lhSmall + 0.7 * scale;
      });

      let pgy = cursorY + headerBarH + pad + 2 * scale;
      pdf.setFont('helvetica', 'bold');
      setColor(theme.pengayaanAccent);
      pdf.text('Pengayaan', rightHalfStart, pgy);
      pgy += lhSmall + 0.5 * scale;
      pengLines.forEach((lines) => {
        setFill(theme.pengayaanAccent);
        pdf.circle(rightHalfStart + 0.8, pgy - 0.8 * scale, 0.55 * scale, 'F');
        pdf.setFont('helvetica', 'normal');
        setColor('#334155');
        pdf.text(lines, rightHalfStart + 2.2, pgy, { lineHeightFactor: 1.15 });
        pgy += lines.length * lhSmall + 0.7 * scale;
      });

      // 8. Keselamatan
      const sX = margin + r5ColW + colGap;
      drawCardFrame(sX, cursorY, r5ColW, row5H);
      drawCardHeader(sX, cursorY, r5ColW, `8. ${rph.tajukKeselamatan}`, theme.keselamatanHeaderBg);
      let sy = cursorY + headerBarH + pad + 2 * scale;
      kesLines.forEach((lines) => {
        drawCheckCircle(sX + pad + 1.4 * scale, sy - 0.8 * scale, 1.3 * scale, theme.keselamatanHeaderBg);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(fsSmall);
        setColor('#334155');
        pdf.text(lines, sX + pad + 3.8 * scale, sy, { lineHeightFactor: 1.15 });
        sy += lines.length * lhSmall + 0.8 * scale;
      });
      const badgeText = pdfSafeText(rph.lencanaKeselamatan);
      const badgeW = Math.min(r5ColW - pad * 2, pdf.getTextWidth(badgeText) + 5);
      const badgeH = 4.4 * scale;
      setFill('#fef3c7');
      setStroke('#f59e0b', 0.25);
      pdf.roundedRect(sX + r5ColW - pad - badgeW, cursorY + row5H - pad - badgeH, badgeW, badgeH, 1.2, 1.2, 'FD');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(fsSmall * 0.92);
      setColor('#92400e');
      pdf.text(badgeText, sX + r5ColW - pad - badgeW / 2, cursorY + row5H - pad - 1.3 * scale, { align: 'center' });

      // 9. Refleksi Guru
      const rX = sX + r5ColW + colGap;
      drawCardFrame(rX, cursorY, r5ColW, row5H);
      drawCardHeader(rX, cursorY, r5ColW, '9. Refleksi Guru', theme.refleksiHeaderBg);
      let ry = cursorY + headerBarH + pad + 2 * scale;
      const isDrafRef = rph.modRefleksi === 'draf';
      const refRows: [string, string][] = [
        ['Bilangan murid hadir', `: ${(isDrafRef && rph.refleksiGuru.bilanganHadir) || '____'} orang`],
        ['Murid capai objektif', `: ${(isDrafRef && rph.refleksiGuru.capaiObjektif) || '____'} orang`],
        ['Murid belum capai', `: ${(isDrafRef && rph.refleksiGuru.belumCapai) || '____'} orang`],
      ];
      pdf.setFontSize(fsSmall);
      refRows.forEach(([l, v]) => {
        pdf.setFont('helvetica', 'normal');
        setColor('#334155');
        pdf.text(pdfSafeText(l), rX + pad, ry);
        pdf.setFont('helvetica', 'bold');
        pdf.text(pdfSafeText(v), rX + r5ColW - pad, ry, { align: 'right' });
        ry += lhSmall + 0.3 * scale;
      });
      pdf.setFont('helvetica', 'normal');
      setColor('#334155');
      pdf.text(kekLines, rX + pad, ry, { lineHeightFactor: 1.15 });
      ry += kekLines.length * lhSmall + 0.4 * scale;
      pdf.text(kknLines, rX + pad, ry, { lineHeightFactor: 1.15 });
      ry += kknLines.length * lhSmall + 0.8 * scale;

      const cadH = Math.max(6 * scale, cursorY + row5H - pad - ry);
      setFill('#eef2ff');
      setStroke('#c7d2fe', 0.25);
      pdf.roundedRect(rX + pad, ry, r5ColW - pad * 2, cadH, 1.4, 1.4, 'FD');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(fsSmall * 0.95);
      setColor('#312e81');
      pdf.text('Cadangan penambahbaikan:', rX + pad + 1.4, ry + 2.4 * scale);
      pdf.setFont('helvetica', 'normal');
      setColor('#334155');
      pdf.text(refCadLines, rX + pad + 1.4, ry + 2.4 * scale + lhSmall, { lineHeightFactor: 1.12 });
    }

    cursorY += row5H + gap;

    // ==================== ROW 6: FOOTER BANNER ====================
    const footerH = 10.5 * scale;
    if (draw) {
      setFill(theme.footerBg);
      pdf.roundedRect(margin, cursorY, contentW, footerH, radius, radius, 'F');

      const badgeW = 48 * scale;
      const bannerW = contentW - pad * 3 - badgeW;
      setFill(theme.footerBannerBg);
      pdf.roundedRect(margin + pad, cursorY + 1.8 * scale, bannerW, footerH - 3.6 * scale, 1.8, 1.8, 'F');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(fsHeader);
      setColor('#0f172a');
      pdf.text(pdfSafeText(rph.sloganFooter), margin + pad + bannerW / 2, cursorY + footerH * 0.58, {
        align: 'center',
        maxWidth: bannerW - 4,
      });

      const badgeX = margin + pad * 2 + bannerW;
      setFill(theme.footerBadgeBg);
      pdf.roundedRect(badgeX, cursorY + 1.8 * scale, badgeW, footerH - 3.6 * scale, 1.8, 1.8, 'F');
      pdf.setFontSize(fsSmall);
      setColor('#ffffff');
      const lencanaLines = wrap(rph.lencanaFooter, badgeW - 3, fsSmall, 'bold');
      pdf.text(lencanaLines, badgeX + badgeW / 2, cursorY + (lencanaLines.length > 1 ? 4 * scale : footerH * 0.58), {
        align: 'center',
        lineHeightFactor: 1.1,
      });
    }

    const totalH = cursorY + footerH - margin;
    return { headerH, row2H, row3H, row4H, row5H, footerH, gap, totalH };
  };

  // Pass 1 & refinement: guarantee total height fits strictly onto 1 A4 sheet
  const measureDoc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const initialMetrics = renderPass(measureDoc, 1, false);
  let fitScale =
    initialMetrics.totalH > usableH
      ? Math.max(0.62, (usableH - 1.5) / initialMetrics.totalH)
      : Math.min(1.04, (usableH - 1.5) / initialMetrics.totalH);

  for (let i = 0; i < 3; i += 1) {
    const checkMetrics = renderPass(measureDoc, fitScale, false);
    if (checkMetrics.totalH <= usableH - 0.5) break;
    fitScale = Math.max(0.58, fitScale * ((usableH - 1.5) / checkMetrics.totalH));
  }

  // Pass 2: Render crisp vector + real editable text PDF scaled strictly onto 1 A4 sheet
  const finalDoc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });
  renderPass(finalDoc, fitScale, true);

  return finalDoc.output('blob');
}
