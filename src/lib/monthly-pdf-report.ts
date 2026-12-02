import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { CalendarNote } from "@/components/ui/tear-off-calendar";

export interface MonthlyNoteEntry {
  key: string; // YYYY-MM-DD
  day: number;
  note: CalendarNote;
}

function formatFullDateId(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

/**
 * StandardFonts (WinAnsi) hanya mendukung karakter Latin-1.
 * Karakter di luar rentang tersebut (seperti emoji) dibersihkan agar tidak error saat render PDF.
 */
function toWinAnsiSafe(text: string): string {
  return text.replace(/[^\x20-\x7E\xA0-\xFF\n\r\t]/g, "");
}

function wrapText(
  text: string,
  maxWidth: number,
  font: { widthOfTextAtSize: (t: string, size: number) => number },
  fontSize: number
): string[] {
  const paragraphs = text.split(/\r?\n/);
  const result: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      result.push("");
      continue;
    }
    const words = trimmed.split(/\s+/);
    let currentLine = "";

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) result.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) result.push(currentLine);
  }

  return result;
}

/**
 * Membuat dan langsung mengunduh file PDF laporan catatan bulanan.
 * Menggunakan pdf-lib agar berjalan lancar di mobile web app (PWA) maupun desktop.
 */
export async function openMonthlyPdfReport(params: {
  year: number;
  month: number; // 0-indexed
  monthName: string;
  entries: MonthlyNoteEntry[];
}): Promise<void> {
  const { year, month, monthName, entries } = params;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const printedAt = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28; // A4 portrait
  const pageHeight = 841.89;
  const margin = 45;
  const contentWidth = pageWidth - margin * 2;

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const ensureSpace = (neededHeight: number) => {
    if (y - neededHeight < margin) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
    }
  };

  // Header
  page.drawText(toWinAnsiSafe(`Laporan Catatan Bulanan - ${monthName} ${year}`), {
    x: margin,
    y,
    size: 18,
    font: fontBold,
    color: rgb(0.06, 0.09, 0.16),
  });
  y -= 20;

  page.drawText(
    toWinAnsiSafe(`Total Hari Terisi: ${entries.length} dari ${daysInMonth} hari   |   Dicetak: ${printedAt}`),
    {
      x: margin,
      y,
      size: 10,
      font: fontRegular,
      color: rgb(0.28, 0.33, 0.41),
    }
  );
  y -= 12;

  page.drawLine({
    start: { x: margin, y },
    end: { x: pageWidth - margin, y },
    thickness: 1,
    color: rgb(0.8, 0.84, 0.88),
  });
  y -= 22;

  // Entries
  const bodySize = 10.5;
  const lineHeight = 15;

  for (const { key, note } of entries) {
    const dateLabel = toWinAnsiSafe(formatFullDateId(key));
    const safeBody = toWinAnsiSafe(note.text.trim()) || "(Catatan berisi karakter non-teks)";
    const lines = wrapText(safeBody, contentWidth - 8, fontRegular, bodySize);

    ensureSpace(36);

    page.drawText(dateLabel, {
      x: margin,
      y,
      size: 11.5,
      font: fontBold,
      color: rgb(0.06, 0.09, 0.16),
    });
    y -= 16;

    for (const line of lines) {
      ensureSpace(lineHeight + 4);
      if (line) {
        page.drawText(line, {
          x: margin + 4,
          y,
          size: bodySize,
          font: fontRegular,
          color: rgb(0.2, 0.25, 0.33),
        });
      }
      y -= lineHeight;
    }

    y -= 6;
    ensureSpace(12);
    page.drawLine({
      start: { x: margin, y },
      end: { x: pageWidth - margin, y },
      thickness: 0.5,
      color: rgb(0.89, 0.91, 0.94),
    });
    y -= 16;
  }

  const pdfBytes = await pdfDoc.save();
  const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);

  const safeMonth = monthName.toLowerCase().replace(/\s+/g, "-");
  const link = document.createElement("a");
  link.href = url;
  link.download = `Laporan-Catatan-${safeMonth}-${year}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
