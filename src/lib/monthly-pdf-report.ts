import type { CalendarNote } from "@/components/ui/tear-off-calendar";
import { NOTE_COLORS } from "@/components/ui/tear-off-calendar";

export interface MonthlyNoteEntry {
  key: string; // YYYY-MM-DD
  day: number;
  note: CalendarNote;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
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
 * Membuka jendela laporan bulanan siap cetak / simpan sebagai PDF.
 */
export function openMonthlyPdfReport(params: {
  year: number;
  month: number; // 0-indexed
  monthName: string;
  entries: MonthlyNoteEntry[];
}): void {
  const { year, month, monthName, entries } = params;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const printedAt = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

  const rowsHtml = entries
    .map(({ key, note }) => {
      const color = NOTE_COLORS[note.color ?? "yellow"]?.[1] ?? "#facc15";
      const dateLabel = escapeHtml(formatFullDateId(key));
      const noteBody = escapeHtml(note.text.trim());
      return `
        <article class="entry">
          <div class="entry-header">
            <span class="dot" style="background:${color}"></span>
            <span class="entry-date">${dateLabel}</span>
          </div>
          <div class="entry-body">${noteBody}</div>
        </article>
      `;
    })
    .join("");

  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Laporan Catatan ${escapeHtml(monthName)} ${year}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
      color: #1e293b;
      margin: 0;
      padding: 32px 24px;
      background: #f8fafc;
      line-height: 1.6;
    }
    .sheet {
      max-width: 780px;
      margin: 0 auto;
      background: #ffffff;
      padding: 36px 40px;
      border-radius: 12px;
      box-shadow: 0 4px 20px rgba(15, 23, 42, 0.08);
    }
    .toolbar {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-bottom: 20px;
    }
    .btn-print {
      background: #0f172a;
      color: #ffffff;
      border: 0;
      padding: 9px 16px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn-print:hover { background: #334155; }
    header {
      border-bottom: 2px solid #e2e8f0;
      padding-bottom: 16px;
      margin-bottom: 24px;
    }
    h1 {
      margin: 0 0 6px;
      font-size: 24px;
      color: #0f172a;
    }
    .meta {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      font-size: 13px;
      color: #475569;
    }
    .entry {
      padding: 14px 16px;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      margin-bottom: 14px;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .entry-header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;
    }
    .dot {
      width: 10px;
      height: 10px;
      border-radius: 3px;
      display: inline-block;
      flex-shrink: 0;
    }
    .entry-date {
      font-weight: 700;
      font-size: 14px;
      color: #0f172a;
    }
    .entry-body {
      font-size: 14px;
      color: #334155;
      white-space: pre-wrap;
      word-break: break-word;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .sheet { box-shadow: none; padding: 0; max-width: 100%; }
      .toolbar { display: none; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="toolbar">
      <button class="btn-print" onclick="window.print()">Simpan / Cetak PDF</button>
    </div>
    <header>
      <h1>Laporan Catatan Bulanan — ${escapeHtml(monthName)} ${year}</h1>
      <div class="meta">
        <span><strong>Total Hari Terisi:</strong> ${entries.length} dari ${daysInMonth} hari</span>
        <span><strong>Dicetak:</strong> ${escapeHtml(printedAt)}</span>
      </div>
    </header>
    <main>
      ${rowsHtml}
    </main>
  </div>
  <script>
    window.addEventListener("load", function () {
      setTimeout(function () { window.print(); }, 250);
    });
  </script>
</body>
</html>`;

  const win = window.open("", "_blank");
  if (!win) {
    window.alert("Popup diblokir browser. Izinkan popup untuk membuka laporan PDF.");
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
}
