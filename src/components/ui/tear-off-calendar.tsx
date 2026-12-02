"use client";

import * as React from "react";
import { CaretDoubleDown, CaretLeft, CaretRight, FileText, Plus, PushPin, Trash, X } from "@phosphor-icons/react";
import type { DailyPrayerRecord } from "@/types/journal";
import { openMonthlyPdfReport } from "@/lib/monthly-pdf-report";

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

/* ------------------------------------------ types ------------------------------------------ */

export type NoteColor = "yellow" | "pink" | "mint" | "sky" | "peach" | "lavender";

export interface CalendarNote {
  text: string;
  color?: NoteColor;
}

/** Notes by day, keyed "YYYY-MM-DD" */
export type CalendarNotes = Record<string, CalendarNote>;

export interface TearOffCalendarProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Month on the first sheet of the pad; defaults to the current month */
  defaultMonth?: Date;
  /** Overrides "today" (handy for demos and tests) */
  today?: Date;
  /** Controlled notes */
  notes?: CalendarNotes;
  defaultNotes?: CalendarNotes;
  onNotesChange?: (notes: CalendarNotes) => void;
  onSaveNote?: (dateKey: string, note: CalendarNote | null, allNotes: CalendarNotes) => void;
  /** Current streak status to display on calendar */
  streak?: { count: number; isActive: boolean };
  /** Data absen sholat 5 waktu untuk indikator titik / badge per tanggal */
  prayers?: Record<string, DailyPrayerRecord>;
  /** Fires with the first day of the month that is now on top */
  onMonthChange?: (month: Date) => void;
  /** Fires with the month that was just torn off */
  onTear?: (month: Date) => void;
  /** Fires when a date is selected or opened */
  onSelectDay?: (dateKey: string) => void;
  /** Side panel, binding strip, today marker and pin */
  accent?: string;
  /** Any BCP 47 locale; month and weekday names come from Intl */
  locale?: string;
  /** 0 = Sunday, 1 = Monday */
  weekStartsOn?: 0 | 1;
  fontFamily?: string;
  /** Font of the handwritten notes */
  noteFontFamily?: string;
  /** Loads "Caveat" & "Kalam" from Google Fonts for the notes; turn off if you ship your own font */
  loadNoteFont?: boolean;
}

/* ----------------------------------------- constants --------------------------------------- */

export const NOTE_COLORS: Record<NoteColor, [string, string]> = {
  yellow: ["#fffde7", "#fef08a"],
  pink: ["#fff1f2", "#fbcfe8"],
  mint: ["#f0fdf4", "#bbf7d0"],
  sky: ["#f0f9ff", "#bae6fd"],
  peach: ["#fff7ed", "#fed7aa"],
  lavender: ["#faf5ff", "#e9d5ff"],
};

export const COLOR_NAMES = Object.keys(NOTE_COLORS) as NoteColor[];
export const COLOR_LABELS: Record<NoteColor, string> = {
  yellow: "Kuning Pastel",
  pink: "Pink Manis",
  mint: "Hijau Mint",
  sky: "Biru Langit",
  peach: "Peach Hangat",
  lavender: "Ungu Lavender",
};

export function getColorForDate(dateKey: string): NoteColor {
  const parts = dateKey.split("-");
  const day = parseInt(parts[2] || "1", 10);
  const colorCycle: NoteColor[] = ["yellow", "pink", "mint", "sky", "peach", "lavender"];
  return colorCycle[Math.max(0, day - 1) % colorCycle.length];
}

const FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Helvetica Neue", "Inter", system-ui, sans-serif';
const NOTE_FONT = '"Kalam", "Caveat", "Indie Flower", "Segoe Print", cursive';
const NOTE_FONT_URL = "https://fonts.googleapis.com/css2?family=Caveat:wght@500;600;700&family=Kalam:wght@400;700&family=Indie+Flower&display=swap";

const STRIP = 30; // height of the binding strip
const TEAR_Y = STRIP + 6; // the perforation: the paper rips along this line
const STUB_H = TEAR_Y - STRIP + 8;
const NOTE_MAX = 140;

const pad2 = (n: number) => String(n).padStart(2, "0");
const keyOf = (y: number, m: number, d: number) => `${y}-${pad2(m + 1)}-${pad2(d)}`;
const keyOfDate = (d: Date) => keyOf(d.getFullYear(), d.getMonth(), d.getDate());
const dayOfKey = (key: string) => Number(key.slice(8, 10));

interface DayCell {
  key: string;
  day: number;
  weekday: number;
  inMonth: boolean;
}

function buildMonth(year: number, month: number, weekStartsOn: 0 | 1): DayCell[] {
  const lead = (new Date(year, month, 1).getDay() - weekStartsOn + 7) % 7;
  return Array.from({ length: 42 }, (_, i) => {
    const date = new Date(year, month, 1 - lead + i);
    return { key: keyOfDate(date), day: date.getDate(), weekday: date.getDay(), inMonth: date.getMonth() === month };
  });
}

interface Names {
  monthsLong: string[];
  monthsShort: string[];
  monthsNarrow: string[];
  weekdaysLong: string[];
  weekdaysShort: string[];
}

function makeNames(locale: string): Names {
  const safe = (style: Intl.DateTimeFormatOptions) => {
    try {
      return new Intl.DateTimeFormat(locale, style);
    } catch {
      return new Intl.DateTimeFormat("id-ID", style);
    }
  };
  const months = (style: "long" | "short" | "narrow") => {
    const f = safe({ month: style });
    return Array.from({ length: 12 }, (_, i) => f.format(new Date(2024, i, 1)));
  };
  const weekdays = (style: "long" | "short") => {
    const f = safe({ weekday: style });
    return Array.from({ length: 7 }, (_, i) => f.format(new Date(2024, 0, 7 + i)));
  };
  return { monthsLong: months("long"), monthsShort: months("short"), monthsNarrow: months("narrow"), weekdaysLong: weekdays("long"), weekdaysShort: weekdays("short") };
}

/* ------------------------------------------- styles ---------------------------------------- */

const STYLES = `
.toc-root{-webkit-font-smoothing:antialiased;-webkit-tap-highlight-color:transparent}
.toc-paper::before{content:"";position:absolute;inset:0;pointer-events:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .05 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
.toc-zone{position:absolute;z-index:8;cursor:grab;touch-action:none}
.toc-perf{position:absolute;left:5px;right:5px;height:2px;z-index:7;pointer-events:none;background-image:radial-gradient(circle,color-mix(in srgb,currentColor 38%,transparent) 0,color-mix(in srgb,currentColor 38%,transparent) .8px,transparent 1.1px);background-size:6px 2px}
.toc-crumb{position:absolute;left:0;top:0;width:var(--s);height:var(--s);border-radius:1px;pointer-events:none;box-shadow:0 1px 1.5px rgba(0,0,0,.4);animation:toc-crumb var(--d) cubic-bezier(.3,.1,.7,1) forwards}
@keyframes toc-crumb{from{transform:translate(var(--x0),var(--y0))}to{transform:translate(var(--x1),var(--y1)) rotate(var(--r));opacity:0}}
.toc-pull svg{animation:toc-bob 1.6s ease-in-out infinite}
@keyframes toc-bob{0%,100%{transform:translateY(-1.5px)}50%{transform:translateY(2px)}}
.toc-enter{animation:toc-sheet-in .4s cubic-bezier(.2,.9,.25,1) both}
@keyframes toc-sheet-in{from{transform:translateY(-12px) scale(1.045) rotate(-1deg);opacity:0}60%{opacity:1}to{transform:none;opacity:1}}

.toc-layer{transform-origin:0 0;transition:transform .72s cubic-bezier(.22,.82,.2,1);backface-visibility:hidden}
.toc-cell{position:relative;transition:filter .5s ease,transform .72s cubic-bezier(.22,.82,.2,1);backface-visibility:hidden}
.toc-cell[data-active="true"]{transform:translateZ(0) scale(var(--toc-k,1));z-index:10;isolation:isolate;filter:none !important}
.toc-soft{transition:filter .5s ease}
.toc-layer[data-zoom="true"] .toc-soft,.toc-layer[data-zoom="true"] .toc-cell:not([data-active="true"]){filter:blur(var(--toc-gb,3px))}
.toc-hit{position:absolute;inset:2px;border:0;padding:0;background:transparent;border-radius:12px;outline:none;cursor:pointer;transition:background-color .2s ease}
.toc-hit:hover{background:color-mix(in srgb,currentColor 7%,transparent)}
.toc-hit:focus-visible{box-shadow:0 0 0 2px var(--toc-accent)}
.toc-hit:disabled{cursor:default;background:transparent}
.toc-num{position:absolute;left:50%;top:50%;display:grid;place-items:center;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:999px;font-size:15px;font-weight:500;font-variant-numeric:tabular-nums;letter-spacing:-.01em;pointer-events:none;z-index:2;transition:transform .55s cubic-bezier(.3,1.2,.4,1),opacity .3s ease}
.toc-hit:hover + .toc-num{transform:scale(1.12)}
.toc-cell[data-out="true"] .toc-num{opacity:.26}
.toc-cell[data-weekend="true"] .toc-num{color:color-mix(in srgb,currentColor 62%,transparent)}
.toc-cell[data-selected="true"] .toc-num{box-shadow:inset 0 0 0 1.5px color-mix(in srgb,currentColor 26%,transparent)}
.toc-cell[data-today="true"] .toc-num{background:var(--toc-accent);color:#fff;font-weight:600;box-shadow:0 5px 12px -4px var(--toc-accent)}
.toc-cell[data-note="true"] .toc-num,.toc-cell[data-active="true"] .toc-num{transform:translate(calc(var(--toc-nx,16px)*-1),calc(var(--toc-ny,13px)*-1)) scale(.66)}
.toc-cell[data-active="true"]{z-index:3}
.toc-cell[data-active="true"]:not([data-today="true"]) .toc-num{box-shadow:none}
.toc-cell[data-active="true"]::before{content:"";position:absolute;inset:1px;border-radius:6px;opacity:0;transition:opacity .45s ease;background:linear-gradient(140deg,color-mix(in srgb,currentColor 9%,transparent),color-mix(in srgb,currentColor 2%,transparent) 55%);box-shadow:0 0 0 .5px color-mix(in srgb,currentColor 18%,transparent),inset 0 .6px 0 rgba(255,255,255,.55),inset 0 -.5px 0 rgba(0,0,0,.08),0 6px 12px -6px rgba(0,0,0,.45)}
.toc-layer[data-zoom="true"] .toc-cell[data-active="true"]::before{opacity:1}

.toc-glass{position:absolute;inset:-80px;z-index:2;opacity:0;pointer-events:none;overflow:hidden;transition:opacity .5s ease}
.toc-layer[data-zoom="true"] .toc-glass{opacity:1;pointer-events:auto}
.toc-glass::after{content:"";position:absolute;inset:0;transform:translateX(-75%);background:linear-gradient(115deg,transparent 42%,rgba(255,255,255,.26) 50%,transparent 58%)}
.toc-layer[data-zoom="true"] .toc-glass::after{animation:toc-sheen .95s .08s ease-out both}
@keyframes toc-sheen{from{transform:translateX(-75%)}to{transform:translateX(75%)}}

.toc-ui{position:absolute;inset:0;z-index:5;pointer-events:none}
.toc-ui>*{opacity:0;transform:translateY(8px);transition:opacity .25s ease,transform .4s cubic-bezier(.2,.9,.3,1)}
.toc-ui[data-on="true"]>*{opacity:1;transform:none;transition-delay:.3s}
.toc-ui[data-on="true"] .toc-bar{pointer-events:auto}
.toc-tool{display:grid;place-items:center;height:36px;min-width:36px;border:0;border-radius:999px;background:transparent;color:inherit;font-size:17px;cursor:pointer;outline:none;transition:background-color .2s ease,transform .15s ease}
.toc-tool:hover{background:color-mix(in srgb,currentColor 9%,transparent)}
.toc-tool:active{transform:scale(.94)}
.toc-tool:focus-visible{box-shadow:0 0 0 2px var(--toc-accent)}
.toc-primary{display:flex;align-items:center;gap:6px;padding:0 15px 0 12px;background:var(--toc-accent);color:#fff;font-size:14px;font-weight:600;box-shadow:0 8px 16px -8px var(--toc-accent)}
.toc-primary:hover{background:color-mix(in srgb,var(--toc-accent) 88%,#000)}
.toc-swatch{width:22px;height:22px;border:0;padding:0;border-radius:999px;cursor:pointer;outline:none;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12);transition:transform .2s cubic-bezier(.3,1.5,.5,1)}
.toc-swatch:hover{transform:scale(1.12)}
.toc-swatch[aria-pressed="true"]{box-shadow:inset 0 0 0 1px rgba(0,0,0,.12),0 0 0 2px var(--toc-ring,#fff),0 0 0 3.5px color-mix(in srgb,currentColor 70%,transparent)}
.toc-swatch:focus-visible{box-shadow:0 0 0 2px var(--toc-accent)}

.toc-slot{position:absolute;left:50%;top:50%;width:160px;height:160px;margin:-80px 0 0 -80px;z-index:1;pointer-events:none;transform:translate(var(--toc-ox,4px),var(--toc-oy,4px)) rotate(var(--r,-3deg)) scale(var(--toc-ns,.2));transition:transform .62s cubic-bezier(.3,1.25,.4,1)}
.toc-cell[data-active="true"] .toc-slot{transform:translate3d(var(--toc-ax,8px),var(--toc-ay,2px),0) rotate(-1.5deg) scale(var(--toc-nsa,.26));backface-visibility:hidden;transform-style:preserve-3d}
.toc-layer[data-zoom="true"] .toc-cell[data-active="true"] .toc-slot{pointer-events:auto}

.toc-sticky{position:absolute;inset:0;color:#1e293b;border-radius:4px 4px 22px 4px/4px 4px 12px 4px;box-shadow:0 12px 20px -10px rgba(0,0,0,.5),0 2px 5px rgba(0,0,0,.12),inset 0 1px 0 rgba(255,255,255,.6);overflow:hidden;transform:translateZ(0);backface-visibility:hidden}
.toc-notebook-lines{position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(90deg,transparent 18px,rgba(239,68,68,0.25) 18px,rgba(239,68,68,0.25) 19px,transparent 19px),repeating-linear-gradient(transparent 0px,transparent 19px,rgba(59,130,246,0.12) 19px,rgba(59,130,246,0.12) 20px);background-position:0 0,0 28px;border-radius:inherit}
.toc-sticky-curl{position:absolute;right:0;bottom:0;width:38px;height:26px;border-radius:0 0 22px 0/0 0 12px 0;background:linear-gradient(318deg,rgba(0,0,0,.15),rgba(0,0,0,0) 58%);pointer-events:none;z-index:2}
.toc-sticky textarea{position:absolute;left:22px;top:28px;width:128px;height:120px;margin:0;padding:0;border:0;outline:0;resize:none;overflow-x:hidden;overflow-y:auto;background:transparent;color:#1e293b;font-family:var(--toc-note-font);font-weight:600;line-height:20px;letter-spacing:0.01em;white-space:pre-wrap;word-break:break-word;-webkit-user-select:text;user-select:text;cursor:text;caret-color:#c2410c;z-index:3;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility;transform:translateZ(0);backface-visibility:hidden}
.toc-sticky textarea[readonly]{-webkit-user-select:none;user-select:none;cursor:inherit;pointer-events:none}
.toc-sticky textarea::placeholder{color:rgba(30,41,59,.38);font-style:italic}
.toc-pin{position:absolute;left:50%;top:-12px;width:40px;height:40px;margin-left:-20px;overflow:visible;z-index:5}

.toc-fresh{animation:toc-note-in .44s cubic-bezier(.2,.9,.3,1.1) both,toc-thump .3s .58s ease-out}
.toc-fresh .toc-pin{animation:toc-pin-in .36s .34s cubic-bezier(.3,1.4,.5,1) both}
.toc-leaving{animation:toc-note-out .32s ease-in forwards}
@keyframes toc-note-in{0%{transform:translate(52px,-78px) rotate(17deg) scale(1.36);opacity:0}55%{opacity:1}100%{transform:none;opacity:1}}
@keyframes toc-pin-in{0%{transform:translate(8px,-60px) rotate(-20deg) scale(1.55);opacity:0}60%{transform:translate(0,3px) scale(.9);opacity:1}100%{transform:none;opacity:1}}
@keyframes toc-thump{0%{transform:none}40%{transform:scale(.962) rotate(.8deg)}100%{transform:none}}
@keyframes toc-note-out{to{transform:translate(-14px,74px) rotate(-13deg) scale(.92);opacity:0}}

.toc-ghost{position:absolute;inset:6px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:0;border-radius:16px;border:2px dashed color-mix(in srgb,currentColor 24%,transparent);background:color-mix(in srgb,currentColor 4%,transparent);color:inherit;font-size:16px;font-weight:600;cursor:pointer;outline:none;animation:toc-fade .4s .34s both;transition:background-color .2s ease,border-color .2s ease}
.toc-ghost:hover,.toc-ghost:focus-visible{border-color:var(--toc-accent);background:color-mix(in srgb,var(--toc-accent) 9%,transparent)}
@keyframes toc-fade{from{opacity:0;transform:scale(.92)}to{opacity:1;transform:none}}

.toc-big{font-weight:700;line-height:.84;letter-spacing:-.055em;font-variant-numeric:tabular-nums;animation:toc-roll .5s cubic-bezier(.2,.9,.3,1) both}
@keyframes toc-roll{from{transform:translateY(22%);opacity:0;filter:blur(6px)}to{transform:none;opacity:1;filter:none}}
.toc-strip-btn{display:grid;place-items:center;width:22px;height:22px;border:0;padding:0;border-radius:999px;background:rgba(255,255,255,.2);color:#fff;font-size:12px;cursor:pointer;outline:none;transition:background-color .2s ease,transform .15s ease}
.toc-strip-btn:hover{background:rgba(255,255,255,.36)}
.toc-strip-btn:active{transform:scale(.9)}
.toc-strip-btn:focus-visible{box-shadow:0 0 0 2px #fff}
.toc-strip-btn:disabled{opacity:.4;cursor:default}
.toc-tick{border:0;padding:3px 0;background:transparent;color:inherit;font:inherit;border-radius:999px;cursor:pointer;outline:none;opacity:.42;transition:opacity .2s ease,background-color .2s ease,color .2s ease}
.toc-tick:hover{opacity:1}
.toc-tick:focus-visible{box-shadow:0 0 0 2px var(--toc-accent);opacity:1}
.toc-tick[aria-current="true"]{opacity:1;font-weight:700;color:var(--toc-accent)}
.toc-tick:disabled{cursor:default}
.toc-side-btn{transition:background-color .2s ease,transform .15s ease;outline:none}
.toc-side-btn:hover{background:rgba(255,255,255,.26)}
.toc-side-btn:active{transform:scale(.96)}
.toc-side-btn:focus-visible{box-shadow:0 0 0 2px #fff}
@media (prefers-reduced-motion: reduce){
  .toc-layer,.toc-slot,.toc-num,.toc-glass,.toc-cell,.toc-soft{transition-duration:.01s !important}
  .toc-enter,.toc-pull svg,.toc-fresh,.toc-fresh .toc-pin,.toc-leaving,.toc-big,.toc-ghost,.toc-glass::after{animation:none !important}
}
`;

/* ------------------------------------------ tearing ---------------------------------------- */

type Side = "r" | "l";
type Pt = [number, number];
type Role = "top" | "under" | "falling";

function sheetOutline(w: number, h: number, seed: number) {
  let r = Math.abs(seed * 9301 + 49297) % 233280;
  const rand = () => {
    r = (r * 9301 + 49297) % 233280;
    return r / 233280;
  };
  const pts: Pt[] = [];
  for (let x = 0; x < w; x += 3 + rand() * 5) pts.push([x, TEAR_Y + rand() * 4.6]);
  pts.push([w, TEAR_Y + rand() * 4], [w, h], [0, h]);
  return pts;
}

function slab(outline: Pt[], x: number, right: boolean) {
  const out: Pt[] = [];
  const inside = (p: Pt) => (right ? p[0] >= x : p[0] <= x);
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i];
    const b = outline[(i + 1) % outline.length];
    if (inside(a)) out.push(a);
    if (inside(a) !== inside(b)) out.push([x, a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])]);
  }
  return out.length > 2 ? `polygon(${out.map((p) => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(",")})` : "polygon(0 0,0 0,0 0)";
}

interface LayerHandle {
  tear: (fast?: boolean) => void;
}

interface LayerProps {
  idx: number;
  role: Role;
  enter: boolean;
  hint: boolean;
  locked: boolean;
  loose: React.ReactNode;
  stubShape: string;
  onTorn: (idx: number) => void;
  onFallen: (idx: number) => void;
  children: React.ReactNode;
}

const SheetLayer = React.forwardRef<LayerHandle, LayerProps>(function SheetLayer({ idx, role, enter, hint, locked, loose, stubShape, onTorn, onFallen, children }, ref) {
  const wrap = React.useRef<HTMLDivElement>(null);
  const sheet = React.useRef<HTMLDivElement>(null);
  const flapWrap = React.useRef<HTMLDivElement>(null);
  const flap = React.useRef<HTMLDivElement>(null);
  const crease = React.useRef<HTMLSpanElement>(null);
  const tint = React.useRef<HTMLSpanElement>(null);
  const stub = React.useRef<HTMLDivElement>(null);
  const stubPaper = React.useRef<HTMLSpanElement>(null);
  const bits = React.useRef<HTMLDivElement>(null);
  const [enterOnce] = React.useState(enter);

  const live = React.useRef({ role, locked, stubShape, onTorn, onFallen });
  live.current = { role, locked, stubShape, onTorn, onFallen };

  const engine = React.useMemo(() => {
    const s = {
      w: 0,
      h: 0,
      mode: "idle" as "idle" | "drag" | "back" | "finish" | "script" | "nudge" | "fall",
      side: "r" as Side,
      t: 0,
      th: 0,
      tt: 0,
      hover: 0,
      hv: 0,
      gx: 0,
      gy: 0,
      px: 0,
      py: 0,
      decided: false,
      crumbAt: 0,
      raf: 0,
      last: 0,
      t0: 0,
      dur: 0,
      calm: false,
      outline: [] as Pt[],
      t0g: 0,
      d1: 30,
      track: [] as Array<[number, number, number]>,
      downX: 0,
      downY: 0,
      fx: 0,
      fy: 0,
      fvx: 0,
      fvy: 0,
      fth: 0,
      fom: 0,
      ft: 0,
    };
    const sign = () => (s.side === "r" ? 1 : -1);
    const pivotX = (t: number) => (s.side === "r" ? s.w * (1 - t) : s.w * t);
    const reach = () => Math.max(150, Math.min(260, Math.hypot(s.w, s.h) * 0.36));

    const begin = (side: Side) => {
      s.side = side;
      s.crumbAt = pivotX(0);
      if (stubPaper.current) stubPaper.current.style.clipPath = live.current.stubShape;
    };
    const crumbs = () => {
      const x = pivotX(s.t);
      const host = bits.current;
      if (Math.abs(x - s.crumbAt) < 24 || !host || s.calm) return;
      s.crumbAt = x;
      for (let i = 0; i < 2; i++) {
        const bit = document.createElement("span");
        bit.className = "toc-crumb bg-card";
        bit.style.cssText = `--s:${(1.6 + Math.random() * 2.8).toFixed(1)}px;--x0:${x.toFixed(1)}px;--y0:${TEAR_Y + 1}px;--x1:${(x + (Math.random() - 0.5) * 54).toFixed(1)}px;--y1:${(TEAR_Y + 34 + Math.random() * 70).toFixed(1)}px;--r:${((Math.random() - 0.5) * 620).toFixed(0)}deg;--d:${(0.5 + Math.random() * 0.5).toFixed(2)}s`;
        bit.addEventListener("animationend", () => bit.remove());
        host.appendChild(bit);
      }
    };
    const apply = () => {
      const fixed = sheet.current;
      const fw = flapWrap.current;
      const fl = flap.current;
      const cr = crease.current;
      const st = stub.current;
      if (!fixed || !fw || !fl || !cr || !st || !s.w || s.mode === "fall") return;
      const ripped = s.t > 0.0005;
      const side: Side = ripped ? s.side : s.hv >= 0 ? "r" : "l";
      const t = Math.max(s.t, Math.abs(s.hv) * 0.05);
      if (t < 0.0005) {
        fixed.style.clipPath = "";
        fw.style.visibility = "hidden";
        st.style.display = "none";
        return;
      }
      const right = side === "r";
      const x = right ? s.w * (1 - t) : s.w * t;
      const angle = ripped ? s.th : s.hv * 3.2;
      const lift = Math.min(1, 0.25 + t * 1.2);
      fixed.style.clipPath = right ? `inset(0 ${(s.w - x).toFixed(1)}px 0 0)` : `inset(0 0 0 ${x.toFixed(1)}px)`;
      fw.style.visibility = "visible";
      fw.style.filter = `drop-shadow(${(right ? -5 : 5) * lift}px ${(4 + 9 * lift).toFixed(1)}px ${(5 + 15 * lift).toFixed(1)}px rgba(0,0,0,${(0.14 + 0.2 * lift).toFixed(2)}))`;
      fl.style.clipPath = slab(s.outline, x, right);
      fl.style.transformOrigin = `${x.toFixed(1)}px ${TEAR_Y}px`;
      fl.style.transform = `perspective(1500px) rotate(${angle.toFixed(3)}deg) rotateY(${((right ? -1 : 1) * 9 * lift).toFixed(2)}deg)`;
      if (tint.current) tint.current.style.opacity = (0.05 * lift).toFixed(3);
      cr.style.left = `${(right ? x : x - 54).toFixed(1)}px`;
      cr.style.background = `linear-gradient(to ${right ? "right" : "left"}, rgba(0,0,0,${(0.2 * lift).toFixed(2)}), rgba(0,0,0,0))`;
      if (ripped) {
        st.style.display = "block";
        st.style.clipPath = right ? `inset(-2px 0 -8px ${x.toFixed(1)}px)` : `inset(-2px ${(s.w - x).toFixed(1)}px -8px 0)`;
      } else {
        st.style.display = "none";
      }
    };
    const detach = () => {
      s.t = 1;
      apply();
      const a = (s.th * Math.PI) / 180;
      const dx = pivotX(1) - s.w / 2;
      const dy = TEAR_Y - s.h / 2;
      s.fx = dx - (dx * Math.cos(a) - dy * Math.sin(a));
      s.fy = dy - (dx * Math.sin(a) + dy * Math.cos(a));
      s.fth = s.th;
      const first = s.track[0];
      const lastSample = s.track[s.track.length - 1];
      const span = first && lastSample ? Math.max(16, lastSample[0] - first[0]) : 0;
      const vx = span ? ((lastSample[1] - first[1]) / span) * 1000 : 0;
      const vy = span ? ((lastSample[2] - first[2]) / span) * 1000 : 0;
      s.fvx = -sign() * 80 + Math.max(-280, Math.min(280, vx * 0.3));
      s.fvy = 30 + Math.max(-120, Math.min(320, vy * 0.3));
      s.fom = sign() * 55;
      s.ft = 0;
      s.mode = "fall";
      if (sheet.current) sheet.current.style.visibility = "hidden";
      if (flap.current) flap.current.style.transformOrigin = "50% 50%";
      if (crease.current) crease.current.style.background = "none";
      live.current.onTorn(idx);
    };
    const frame = (now: number) => {
      const dt = Math.min(0.034, Math.max(0.001, (now - s.last) / 1000));
      s.last = now;
      let again = true;
      if (s.mode === "drag") {
        const d = Math.hypot(s.px - s.gx, s.py - s.gy);
        if (!s.decided && d > 8) {
          s.decided = true;
          begin(s.gx > s.w / 2 ? "r" : "l");
          const share = Math.min(0.62, (s.side === "r" ? s.w - s.gx : s.gx) / s.w);
          s.t0g = share + 0.06;
          s.d1 = 26 + 70 * share;
        }
        const pull = Math.max(0, d - 8);
        s.tt = s.decided ? Math.min(1, s.t0g * Math.min(1, pull / s.d1) + Math.max(0, pull - s.d1) / reach()) : 0;
        const ox = pivotX(s.tt);
        let dir = ((Math.atan2(s.py - TEAR_Y, s.px - ox) - Math.atan2(s.gy - TEAR_Y, s.gx - ox)) * 180) / Math.PI;
        if (dir > 180) dir -= 360;
        if (dir < -180) dir += 360;
        const want = sign() * Math.min(38, Math.max(4 + 10 * s.tt, sign() * dir * 0.9 + 9 * s.tt));
        const k = Math.min(1, dt * 24);
        s.t += (s.tt - s.t) * k;
        s.th += (want - s.th) * k;
        s.hv += (0 - s.hv) * k;
        crumbs();
        if (s.t > 0.985) detach();
      } else if (s.mode === "back") {
        const k = Math.min(1, dt * 13);
        s.t += (0 - s.t) * k;
        s.th += (0 - s.th) * k;
        s.hv += (s.hover - s.hv) * Math.min(1, dt * 10);
        if (s.t < 0.002 && Math.abs(s.th) < 0.05) {
          s.t = 0;
          s.th = 0;
          s.mode = "idle";
        }
      } else if (s.mode === "finish") {
        s.t = Math.min(1, s.t + dt * (2 + 5.5 * s.t));
        s.th += (sign() * (14 + 12 * s.t) - s.th) * Math.min(1, dt * 12);
        s.hv += (0 - s.hv) * Math.min(1, dt * 20);
        crumbs();
        if (s.t >= 1) detach();
      } else if (s.mode === "script") {
        const p = Math.min(1, (now - s.t0) / s.dur);
        const e = p * p * (3 - 2 * p);
        s.t = e;
        s.th = sign() * (6 + 18 * e) * Math.min(1, p * 4);
        s.hv = 0;
        crumbs();
        if (p >= 1) detach();
      } else if (s.mode === "nudge") {
        const p = Math.min(1, (now - s.t0) / s.dur);
        const e = Math.pow(Math.sin(p * Math.PI), 2);
        s.t = 0.2 * e;
        s.th = sign() * 9 * e;
        if (p >= 1) {
          s.t = 0;
          s.th = 0;
          s.mode = "idle";
        }
      } else if (s.mode === "idle") {
        s.hv += (s.hover - s.hv) * Math.min(1, dt * 10);
        if (Math.abs(s.hover - s.hv) < 0.004) {
          s.hv = s.hover;
          again = false;
        }
      }
      if (s.mode === "fall") {
        s.ft += dt;
        s.fvy += 2500 * dt;
        s.fx += s.fvx * dt;
        s.fy += s.fvy * dt;
        s.fth += s.fom * dt;
        const flutter = Math.sin(s.ft * 11) * 14 * Math.min(1, s.ft * 2.4);
        const el = flap.current;
        if (el) {
          el.style.transform = `perspective(1100px) translate(${s.fx.toFixed(1)}px,${s.fy.toFixed(1)}px) rotate(${s.fth.toFixed(2)}deg) rotateX(${flutter.toFixed(2)}deg)`;
          el.style.opacity = s.ft < 0.44 ? "1" : String(Math.max(0, 1 - (s.ft - 0.44) / 0.4));
        }
        if (s.ft > 0.86) {
          s.raf = 0;
          live.current.onFallen(idx);
          return;
        }
      } else {
        apply();
      }
      s.raf = again ? requestAnimationFrame(frame) : 0;
    };
    const run = () => {
      if (s.raf) return;
      s.last = performance.now();
      s.raf = requestAnimationFrame(frame);
    };
    const reset = () => {
      s.mode = "idle";
      s.t = 0;
      s.th = 0;
      s.hv = 0;
      s.hover = 0;
      if (sheet.current) {
        sheet.current.style.visibility = "";
        sheet.current.style.clipPath = "";
      }
      if (flap.current) {
        flap.current.style.opacity = "";
        flap.current.style.transform = "";
      }
      if (flapWrap.current) flapWrap.current.style.visibility = "hidden";
      if (stub.current) stub.current.style.display = "none";
    };
    return { s, begin, apply, run, reset, reach };
  }, [idx]);

  React.useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const { s } = engine;
    s.calm = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const measure = () => {
      s.w = el.clientWidth;
      s.h = el.clientHeight;
      s.outline = sheetOutline(s.w, s.h, idx);
      engine.apply();
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, [engine, idx]);

  React.useEffect(() => {
    const { s } = engine;
    if (role === "falling") {
      if (s.mode !== "fall") onFallen(idx);
      return;
    }
    if (s.mode === "fall") engine.reset();
    if (role === "under" || locked) {
      s.hover = 0;
      if (s.mode === "drag" || s.mode === "nudge") s.mode = "back";
      engine.run();
    }
  }, [role, locked, engine, idx, onFallen]);

  React.useEffect(() => {
    if (!hint) return;
    const { s } = engine;
    const id = window.setTimeout(() => {
      if (live.current.role !== "top" || live.current.locked || s.mode !== "idle" || s.calm || !s.w) return;
      engine.begin("r");
      s.t0 = performance.now();
      s.dur = 1150;
      s.mode = "nudge";
      engine.run();
    }, 1100);
    return () => window.clearTimeout(id);
  }, [hint, engine]);

  React.useImperativeHandle(
    ref,
    () => ({
      tear(fast) {
        const { s } = engine;
        if (live.current.role !== "top" || s.mode === "finish" || s.mode === "script" || s.mode === "fall") return;
        if (s.calm || !s.w) {
          live.current.onTorn(idx);
          return;
        }
        if (s.t < 0.01) engine.begin("r");
        s.track = [];
        s.t0 = performance.now() - (fast ? 0 : s.t * 560);
        s.dur = fast ? 170 : 560;
        s.mode = "script";
        engine.run();
      },
    }),
    [engine, idx],
  );

  const onPointerDown = (e: React.PointerEvent) => {
    const { s } = engine;
    if (role !== "top" || locked || s.mode === "fall" || s.mode === "script") return;
    const rect = wrap.current?.getBoundingClientRect();
    if (!rect) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    s.decided = false;
    s.gx = e.clientX - rect.left;
    s.gy = e.clientY - rect.top;
    s.px = s.gx;
    s.py = s.gy;
    s.downX = s.gx;
    s.downY = s.gy;
    s.track = [[performance.now(), s.gx, s.gy]];
    s.mode = "drag";
    engine.run();
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const { s } = engine;
    const rect = wrap.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (s.mode === "drag") {
      s.px = x;
      s.py = y;
      s.track.push([performance.now(), x, y]);
      if (s.track.length > 5) s.track.shift();
    } else if (s.mode === "idle" && role === "top" && !locked) {
      const near = x > s.w - 70 && y > s.h - 70 ? 1 : x < 70 && y > s.h - 70 ? -1 : 0;
      if (near !== s.hover) {
        s.hover = near;
        engine.run();
      }
    }
  };

  const onPointerUp = () => {
    const { s } = engine;
    if (s.mode !== "drag") return;
    const right = s.side === "r";
    const traveled = right ? s.downX - s.px : s.px - s.downX;
    const flick = s.track.length >= 2 && traveled > 18;
    if (s.t > 0.44 || flick) {
      s.mode = "finish";
    } else {
      s.mode = "back";
    }
    engine.run();
  };

  const onPointerCancel = () => {
    const { s } = engine;
    if (s.mode === "drag") {
      s.mode = "back";
      engine.run();
    }
  };

  return (
    <div
      ref={wrap}
      className={cn("absolute inset-0 select-none", enterOnce && "toc-enter")}
      style={{ zIndex: role === "falling" ? 20 : role === "top" ? 10 : 1, display: role === "under" ? "none" : "block" }}
    >
      <div ref={sheet} className="toc-paper absolute inset-0 overflow-hidden rounded-[3px] bg-card text-card-foreground shadow-[0_1px_3px_rgba(0,0,0,.08)]">
        {children}
      </div>

      <div ref={bits} className="pointer-events-none absolute inset-0 overflow-hidden" style={{ zIndex: 14 }} />

      <div ref={flapWrap} className="pointer-events-none absolute inset-0" style={{ zIndex: 12, visibility: "hidden" }}>
        <div ref={flap} className="toc-paper absolute inset-0 overflow-hidden rounded-[3px] bg-card text-card-foreground">
          {loose}
          <span ref={tint} className="pointer-events-none absolute inset-0 bg-black transition-opacity" style={{ opacity: 0 }} />
          <span ref={crease} className="pointer-events-none absolute top-0 w-14" style={{ height: TEAR_Y + 12 }} />
        </div>
      </div>

      <div ref={stub} className="pointer-events-none absolute inset-x-0 top-0 overflow-hidden" style={{ height: STUB_H, zIndex: 13, display: "none" }}>
        <span ref={stubPaper} className="absolute inset-0 bg-card shadow-[0_2px_4px_rgba(0,0,0,.18)]" />
      </div>

      <div className="toc-perf text-foreground/40" style={{ top: TEAR_Y - 1 }} />

      {role === "top" && !locked && (
        <>
          <div
            className="toc-zone"
            style={{ right: 0, bottom: 0, width: 80, height: 80 }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
          />
          <div
            className="toc-zone"
            style={{ left: 0, bottom: 0, width: 80, height: 80 }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
          />
        </>
      )}
    </div>
  );
});

/* ------------------------------------------ pushpin ---------------------------------------- */

function Pin() {
  return (
    <svg viewBox="0 0 44 44" className="toc-pin" aria-hidden>
      <defs>
        <filter id="toc-pin-shadow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="2.5" stdDeviation="2.2" floodColor="rgba(0,0,0,0.42)" />
        </filter>
      </defs>
      <g filter="url(#toc-pin-shadow)">
        <path d="M 22 17 L 22 34" stroke="#475569" strokeWidth="2.4" strokeLinecap="round" />
        <ellipse cx="22" cy="16" rx="8" ry="4.5" fill="var(--toc-accent, #ff3d4a)" />
        <ellipse cx="22" cy="14" rx="7.2" ry="3.8" fill="color-mix(in srgb, var(--toc-accent, #ff3d4a) 85%, #fff)" />
        <path d="M 15 14 Q 17 6, 22 5 Q 27 6, 29 14 Z" fill="var(--toc-accent, #ff3d4a)" />
        <ellipse cx="22" cy="5.2" rx="3.6" ry="2" fill="color-mix(in srgb, var(--toc-accent, #ff3d4a) 70%, #fff)" />
        <ellipse cx="21" cy="4.6" rx="1.4" ry="0.8" fill="#fff" opacity="0.8" />
      </g>
    </svg>
  );
}

/* ------------------------------------------ sticky note ------------------------------------ */

interface StickyProps {
  note: CalendarNote;
  tilt: number;
  editable?: boolean;
  fresh?: boolean;
  leaving?: boolean;
  inputRef?: React.Ref<HTMLTextAreaElement>;
  onChange?: (text: string) => void;
  onSave?: () => void;
  onClick?: () => void;
}

function Sticky({ note, tilt, editable, fresh, leaving, inputRef, onChange, onSave, onClick }: StickyProps) {
  const [from, to] = NOTE_COLORS[note.color ?? "yellow"] ?? NOTE_COLORS.yellow;
  const length = note.text.length;
  const size = length <= 16 ? 18 : length <= 38 ? 16 : length <= 62 ? 14 : 13;
  return (
    <div
      className={cn("toc-slot", !editable && onClick && "cursor-pointer")}
      style={{ ["--r" as string]: `${tilt}deg` }}
      onClick={!editable ? onClick : undefined}
    >
      <div
        className={cn("toc-sticky", fresh && "toc-fresh", leaving && "toc-leaving")}
        style={{
          background: `linear-gradient(165deg, ${from}, ${to})`,
          boxShadow: editable ? "0 22px 35px -10px rgba(0,0,0,.38), 0 0 0 1.5px rgba(0,0,0,.08)" : undefined,
        }}
      >
        <span className="toc-notebook-lines" aria-hidden />
        <span className="toc-sticky-curl" aria-hidden />
        <textarea
          ref={inputRef}
          value={note.text}
          readOnly={!editable}
          tabIndex={editable ? 0 : -1}
          aria-hidden={!editable}
          aria-label="Catatan"
          spellCheck={false}
          placeholder={editable ? "Tulis catatan..." : ""}
          style={{ fontSize: size }}
          onChange={(e) => onChange?.(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              onSave?.();
            }
          }}
        />
        <Pin />
      </div>
    </div>
  );
}

/* ----------------------------------------- sheet face -------------------------------------- */

interface FaceProps {
  year: number;
  month: number;
  weekStartsOn: 0 | 1;
  names: Names;
  todayKey: string;
  selectedKey: string;
  notes: CalendarNotes;
  prayers?: Record<string, DailyPrayerRecord>;
  interactive: boolean;
  zoomKey: string | null;
  zoomOpen: boolean;
  draft: CalendarNote | null;
  fresh: boolean;
  leaving: boolean;
  onDay: (key: string) => void;
  onJump: (month: number) => void;
  onDraft: (note: CalendarNote | null) => void;
  onPin: () => void;
  onSave: () => void;
  onCancel: () => void;
  onRemove: () => void;
}

const SheetFace = React.memo(function SheetFace(props: FaceProps) {
  const { year, month, weekStartsOn, names, todayKey, selectedKey, notes, prayers, interactive, zoomKey, zoomOpen, draft, fresh, leaving, onDay, onJump, onDraft, onPin, onSave, onCancel, onRemove } = props;
  const view = React.useRef<HTMLDivElement>(null);
  const layer = React.useRef<HTMLDivElement>(null);
  const grid = React.useRef<HTMLDivElement>(null);
  const input = React.useRef<HTMLTextAreaElement>(null);
  const pinButton = React.useRef<HTMLButtonElement>(null);
  const [zt, setZt] = React.useState<{ x: number; y: number; l: number; k: number } | null>(null);
  const cells = React.useMemo(() => buildMonth(year, month, weekStartsOn), [year, month, weekStartsOn]);

  React.useEffect(() => {
    const g = grid.current;
    const l = layer.current;
    if (!g || !l) return;
    const measure = () => {
      const cw = g.clientWidth / 7;
      const ch = g.clientHeight / 6;
      l.style.setProperty("--toc-ns", String((Math.min(cw, ch) * 0.66) / 160));
      const open = Math.min(ch * 0.74, cw * 0.58);
      l.style.setProperty("--toc-nsa", String(open / 160));
      l.style.setProperty("--toc-ax", `${((cw - open) / 2 - cw * 0.04).toFixed(1)}px`);
      l.style.setProperty("--toc-ay", `${((ch - open) / 2 - ch * 0.04).toFixed(1)}px`);
      l.style.setProperty("--toc-nx", `${(cw * 0.29).toFixed(1)}px`);
      l.style.setProperty("--toc-ny", `${(ch * 0.27).toFixed(1)}px`);
      l.style.setProperty("--toc-ox", `${(cw * 0.08).toFixed(1)}px`);
      l.style.setProperty("--toc-oy", `${(ch * 0.09).toFixed(1)}px`);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(g);
    return () => ro.disconnect();
  }, []);

  React.useLayoutEffect(() => {
    const v = view.current;
    const l = layer.current;
    if (!zoomKey || !zoomOpen || !v || !l) {
      setZt(null);
      return;
    }
    const cell = l.querySelector<HTMLElement>(`[data-cell="${zoomKey}"]`);
    if (!cell) return;
    const measure = () => {
      let x = 0;
      let y = 0;
      let el: HTMLElement | null = cell;
      while (el && el !== l) {
        x += el.offsetLeft;
        y += el.offsetTop;
        el = el.offsetParent as HTMLElement | null;
      }
      const top = TEAR_Y + 46;
      const room = v.clientHeight - top - 76;
      const s = Math.min((v.clientWidth * 0.82) / cell.offsetWidth, room / cell.offsetHeight);
      const near = Math.min(1.8, s);
      const rawX = v.clientWidth / 2 - near * (x + cell.offsetWidth / 2);
      const rawY = top + room / 2 - near * (y + cell.offsetHeight / 2);
      setZt({ l: near, k: s / near, x: Math.round(rawX), y: Math.round(rawY) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(v);
    return () => ro.disconnect();
  }, [zoomKey, zoomOpen]);

  React.useEffect(() => {
    if (!zoomKey || !zoomOpen) return;
    if (draft) {
      const id = window.setTimeout(() => {
        input.current?.focus({ preventScroll: true });
      }, 150);
      return () => window.clearTimeout(id);
    } else {
      const id = window.setTimeout(() => {
        pinButton.current?.focus({ preventScroll: true });
      }, 550);
      return () => window.clearTimeout(id);
    }
  }, [zoomKey, zoomOpen, draft]);

  const onGridKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : e.key === "ArrowDown" ? 7 : e.key === "ArrowUp" ? -7 : 0;
    const target = e.target as HTMLElement;
    if (!step || !target.dataset.tocDay) return;
    const days = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("[data-toc-day]"));
    const next = days[days.indexOf(target as HTMLButtonElement) + step];
    if (!next) return;
    e.preventDefault();
    next.focus();
  };

  const zoomDay = zoomKey ? dayOfKey(zoomKey) : 0;
  const zoomWeekday = zoomKey ? new Date(year, month, zoomDay).getDay() : 0;
  const editing = !!zoomKey && zoomOpen;
  const currentCellNote = zoomKey ? notes[zoomKey] : undefined;

  return (
    <div ref={view} className="absolute inset-0 overflow-hidden">
      <div
        ref={layer}
        data-zoom={editing}
        className="toc-layer absolute inset-0 flex flex-col px-4 pb-2.5 min-[760px]:px-6"
        style={{
          paddingTop: TEAR_Y + 14,
          transform: zt ? `translate3d(${Math.round(zt.x)}px,${Math.round(zt.y)}px,0) scale(${zt.l.toFixed(4)})` : "none",
          ["--toc-k" as string]: zt ? zt.k.toFixed(4) : 1,
          ["--toc-gb" as string]: `${zt ? (7 / zt.l).toFixed(2) : 3}px`,
        }}
      >
        <div className="toc-soft flex items-baseline justify-between gap-3">
          <h3 className="text-[27px] font-bold leading-none tracking-[-0.035em] min-[760px]:text-[30px]">
            {names.monthsLong[month]} <span className="font-light text-muted-foreground">{year}</span>
          </h3>
          <span className="hidden text-[11px] font-semibold uppercase tracking-[.14em] text-muted-foreground min-[420px]:block">Sheet {pad2(month + 1)}/12</span>
        </div>

        <div className="toc-soft mt-3 grid grid-cols-12 text-center text-[11px] font-medium">
          {names.monthsShort.map((label, i) => (
            <button key={i} type="button" className="toc-tick" aria-current={i === month} aria-label={`Go to ${names.monthsLong[i]}`} disabled={!interactive} tabIndex={interactive ? 0 : -1} onClick={() => onJump(i)}>
              <span className="hidden min-[520px]:inline">{label}</span>
              <span className="min-[520px]:hidden">{names.monthsNarrow[i]}</span>
            </button>
          ))}
        </div>

        <div className="toc-soft mt-2.5 grid grid-cols-7 border-t border-border pt-2.5 text-center text-[10.5px] font-semibold uppercase tracking-[.14em] text-muted-foreground">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i}>{names.weekdaysShort[(i + weekStartsOn) % 7]}</span>
          ))}
        </div>

        <div ref={grid} role="grid" aria-label={`${names.monthsLong[month]} ${year}`} className="mt-1 grid min-h-0 flex-1 grid-cols-7 grid-rows-6" onKeyDown={onGridKey}>
          {cells.map((cell) => {
            const active = cell.inMonth && cell.key === zoomKey;
            const note = cell.inMonth ? (active ? (draft ?? notes[cell.key]) : notes[cell.key]) : undefined;
            const tilt = ((cell.day * 37) % 9) - 4;
            const dayPrayer = cell.inMonth ? prayers?.[cell.key] : undefined;
            const prayerPoints = dayPrayer ? (
              (dayPrayer.subuh ? 1 : 0) +
              (dayPrayer.dzuhur ? 1 : 0) +
              (dayPrayer.ashar ? 1 : 0) +
              (dayPrayer.maghrib ? 1 : 0) +
              (dayPrayer.isya ? 1 : 0)
            ) : 0;
            return (
              <div
                key={cell.key}
                role="gridcell"
                className="toc-cell"
                data-cell={cell.inMonth ? cell.key : undefined}
                data-out={!cell.inMonth}
                data-weekend={cell.weekday === 0 || cell.weekday === 6}
                data-today={cell.inMonth && cell.key === todayKey}
                data-selected={cell.inMonth && cell.key === selectedKey}
                data-note={!!note}
                data-active={active}
              >
                {cell.inMonth && (
                  <button
                    type="button"
                    className="toc-hit"
                    data-toc-day={cell.key}
                    disabled={!interactive}
                    tabIndex={interactive ? (cell.key === selectedKey ? 0 : -1) : -1}
                    aria-label={`${names.weekdaysLong[cell.weekday]}, ${names.monthsLong[month]} ${cell.day}${note ? `. Note: ${note.text || "empty"}` : ""}`}
                    onClick={() => onDay(cell.key)}
                  />
                )}
                <span className="toc-num" aria-hidden>
                  {pad2(cell.day)}
                </span>

                {/* 5 mini dots prayer indicators */}
                {cell.inMonth && prayerPoints > 0 && !active && (
                  <div
                    className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 z-[3] flex items-center gap-[2px] rounded-full bg-background/85 px-1 py-0.5 backdrop-blur-[2px] shadow-xs"
                    title={`Bekal Sholat: ${prayerPoints}/5 waktu`}
                  >
                    <span
                      className={`h-1 w-1 rounded-full shadow-xs transition-colors ${!dayPrayer?.subuh ? "bg-stone-300 dark:bg-stone-700" : ""}`}
                      style={dayPrayer?.subuh ? { backgroundColor: "var(--toc-accent, #ff3d4a)" } : undefined}
                    />
                    <span
                      className={`h-1 w-1 rounded-full shadow-xs transition-colors ${!dayPrayer?.dzuhur ? "bg-stone-300 dark:bg-stone-700" : ""}`}
                      style={dayPrayer?.dzuhur ? { backgroundColor: "var(--toc-accent, #ff3d4a)" } : undefined}
                    />
                    <span
                      className={`h-1 w-1 rounded-full shadow-xs transition-colors ${!dayPrayer?.ashar ? "bg-stone-300 dark:bg-stone-700" : ""}`}
                      style={dayPrayer?.ashar ? { backgroundColor: "var(--toc-accent, #ff3d4a)" } : undefined}
                    />
                    <span
                      className={`h-1 w-1 rounded-full shadow-xs transition-colors ${!dayPrayer?.maghrib ? "bg-stone-300 dark:bg-stone-700" : ""}`}
                      style={dayPrayer?.maghrib ? { backgroundColor: "var(--toc-accent, #ff3d4a)" } : undefined}
                    />
                    <span
                      className={`h-1 w-1 rounded-full shadow-xs transition-colors ${!dayPrayer?.isya ? "bg-stone-300 dark:bg-stone-700" : ""}`}
                      style={dayPrayer?.isya ? { backgroundColor: "var(--toc-accent, #ff3d4a)" } : undefined}
                    />
                  </div>
                )}

                {/* Grid view: mini note */}
                {note && !active && (
                  <Sticky
                    note={note}
                    tilt={tilt}
                  />
                )}

                {/* Active cell: note stays right here in place with full size! */}
                {active && (note || draft) && (
                  <Sticky
                    note={draft ?? note!}
                    tilt={tilt}
                    editable={editing && !!draft}
                    fresh={active && fresh}
                    leaving={active && leaving}
                    inputRef={active && draft ? input : undefined}
                    onChange={active && draft ? (text) => onDraft({ ...(draft ?? note!), text }) : undefined}
                    onSave={active && draft ? onSave : undefined}
                    onClick={!draft ? onPin : undefined}
                  />
                )}

                {/* Active cell with no note yet: Dashed "Pin a note" button in place */}
                {active && !note && !draft && (
                  <div className="toc-slot">
                    <button type="button" className="toc-ghost group" tabIndex={editing ? 0 : -1} onClick={onPin}>
                      <PushPin weight="fill" style={{ fontSize: 34, color: "var(--toc-accent, #ff3d4a)" }} />
                      <span className="font-semibold text-stone-800 dark:text-stone-200 group-hover:text-primary transition-colors text-sm sm:text-base">
                        Pin a note
                      </span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <p className="toc-soft toc-pull pointer-events-none flex h-5 shrink-0 items-end justify-center gap-1.5 text-[9.5px] font-semibold uppercase leading-none tracking-[.2em] text-muted-foreground">
          <CaretDoubleDown weight="bold" /> Pull to tear off
        </p>

        <div className="toc-glass bg-card/[0.36]" aria-hidden onClick={onSave} />
      </div>

      {/* Floating UI over zoomed sheet */}
      <div className="toc-ui" data-on={editing} role={zoomKey ? "dialog" : undefined} aria-label={zoomKey ? "Catatan Buku Tanggal" : undefined}>
        {/* Top date capsule pill: cleanly positioned under binding strip */}
        <div className="absolute inset-x-0 flex justify-center pointer-events-auto" style={{ top: TEAR_Y + 10 }}>
          <p className="rounded-full border border-border bg-background/[0.88] px-4 py-1.5 text-[12.5px] sm:text-[13px] font-semibold tracking-[-0.01em] text-foreground shadow-sm backdrop-blur-xl">
            {zoomKey ? `${names.weekdaysLong[zoomWeekday]}, ${zoomDay} ${names.monthsLong[month]} ${year}` : ""}
          </p>
        </div>

        {/* Bottom Floating Bar */}
        {draft ? (
          <div className="absolute inset-x-0 bottom-3.5 flex justify-center pointer-events-auto">
            <div className="toc-bar flex items-center gap-1.5 rounded-full border border-border bg-background/[0.92] p-1.5 text-foreground shadow-[0_14px_30px_-14px_rgba(0,0,0,.45)] backdrop-blur-xl animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-center gap-1.5 px-1.5" role="group" aria-label="Pilihan warna kertas">
                {COLOR_NAMES.map((name) => (
                  <button
                    key={name}
                    type="button"
                    className="toc-swatch"
                    title={COLOR_LABELS[name]}
                    aria-label={COLOR_LABELS[name]}
                    aria-pressed={(draft.color ?? "yellow") === name}
                    tabIndex={editing ? 0 : -1}
                    style={{ background: `linear-gradient(165deg, ${NOTE_COLORS[name][0]}, ${NOTE_COLORS[name][1]})` }}
                    onClick={() => onDraft({ ...draft, color: name })}
                  />
                ))}
              </div>
              <span className="mx-0.5 h-5 w-px bg-border" aria-hidden />
              {currentCellNote && (
                <button
                  type="button"
                  className="toc-tool text-stone-500 hover:text-red-500 hover:bg-red-500/10"
                  aria-label="Hapus catatan"
                  title="Hapus catatan"
                  tabIndex={editing ? 0 : -1}
                  onClick={onRemove}
                >
                  <Trash />
                </button>
              )}
              <button
                type="button"
                className="toc-tool"
                aria-label="Batal"
                title="Batal (Esc)"
                tabIndex={editing ? 0 : -1}
                onClick={onCancel}
              >
                <X />
              </button>
              <button
                type="button"
                className="toc-tool toc-primary flex items-center gap-1.5 rounded-full px-4 text-xs sm:text-sm font-bold shadow-md transition-transform hover:scale-105 active:scale-95"
                tabIndex={editing ? 0 : -1}
                onClick={onSave}
              >
                <span>🔥</span>
                <span>Simpan</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="absolute inset-x-0 bottom-3.5 flex justify-center pointer-events-auto">
            <div className="toc-bar flex items-center gap-1.5 rounded-full border border-border bg-background/[0.92] p-1.5 text-foreground shadow-[0_14px_30px_-14px_rgba(0,0,0,.45)] backdrop-blur-xl">
              <button
                type="button"
                className="toc-tool px-3.5 text-[13.5px] sm:text-[14px] font-semibold text-stone-600 dark:text-stone-300 hover:text-foreground transition-colors"
                tabIndex={editing ? 0 : -1}
                onClick={onCancel}
              >
                Close
              </button>
              <button
                ref={pinButton}
                type="button"
                className="toc-tool toc-primary flex items-center gap-1.5 rounded-full px-4 text-[13px] sm:text-[14px] font-bold"
                tabIndex={editing ? 0 : -1}
                onClick={onPin}
              >
                <PushPin weight="fill" />
                <span>{currentCellNote ? "Edit note" : "Pin a note"}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

/* ------------------------------------------ component -------------------------------------- */

const STUB_SHAPES = [
  "polygon(0 0,100% 0,100% 62%,96% 38%,91% 78%,86% 44%,80% 92%,74% 50%,69% 70%,63% 36%,57% 88%,50% 46%,44% 76%,38% 40%,31% 96%,25% 52%,19% 72%,12% 38%,6% 84%,0 48%)",
  "polygon(4% 0,100% 0,100% 44%,93% 86%,88% 40%,81% 66%,75% 34%,68% 94%,61% 48%,55% 72%,47% 38%,40% 90%,33% 46%,27% 70%,20% 36%,13% 82%,8% 44%,4% 66%)",
  "polygon(0 0,93% 0,93% 58%,87% 36%,82% 82%,76% 46%,70% 68%,64% 34%,58% 92%,52% 44%,45% 74%,39% 38%,32% 86%,26% 48%,20% 70%,14% 36%,7% 88%,0 52%)",
];

export function TearOffCalendar({
  defaultMonth,
  today,
  notes: notesProp,
  defaultNotes,
  onNotesChange,
  onSaveNote,
  streak,
  prayers,
  onMonthChange,
  onTear,
  onSelectDay,
  accent = "#ff3d4a",
  locale = "id-ID",
  weekStartsOn = 0,
  fontFamily = FONT,
  noteFontFamily = NOTE_FONT,
  loadNoteFont = true,
  className,
  style,
  ...props
}: TearOffCalendarProps) {
  const [now] = React.useState(() => today ?? new Date());
  const [base] = React.useState(() => {
    const d = defaultMonth ?? now;
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const todayKey = keyOfDate(now);
  const names = React.useMemo(() => makeNames(locale), [locale]);

  const [index, setIndex] = React.useState(0);
  const [fallers, setFallers] = React.useState<number[]>([]);
  const [torn, setTorn] = React.useState(0);
  const [entering, setEntering] = React.useState<number | null>(null);
  const [picked, setPicked] = React.useState(todayKey);
  const [innerNotes, setInnerNotes] = React.useState<CalendarNotes>(defaultNotes ?? {});
  const notes = notesProp ?? innerNotes;

  const [zoomKey, setZoomKey] = React.useState<string | null>(null);
  const [zoomOpen, setZoomOpen] = React.useState(false);
  const [draft, setDraft] = React.useState<CalendarNote | null>(null);
  const [fresh, setFresh] = React.useState(false);
  const [leaving, setLeaving] = React.useState(false);
  const [celebration, setCelebration] = React.useState<{ show: boolean; count: number } | null>(null);

  const root = React.useRef<HTMLDivElement>(null);
  const handles = React.useRef(new Map<number, LayerHandle>());
  const queue = React.useRef(0);
  const timers = React.useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timers.current.push(id);
    return id;
  };
  React.useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  const view = new Date(base.getFullYear(), base.getMonth() + index, 1);
  const vy = view.getFullYear();
  const vm = view.getMonth();
  const monthPrefix = `${vy}-${pad2(vm + 1)}-`;
  const selectedKey = picked.startsWith(monthPrefix) ? picked : todayKey.startsWith(monthPrefix) ? todayKey : keyOf(vy, vm, 1);
  const selectedDay = dayOfKey(selectedKey);
  const selectedWeekday = new Date(vy, vm, selectedDay).getDay();

  const state = React.useRef({ index, zoomKey, zoomOpen, draft, notes, selectedKey });
  state.current = { index, zoomKey, zoomOpen, draft, notes, selectedKey };
  const outside = React.useRef({ onNotesChange, onSaveNote, onMonthChange, onTear, onSelectDay, controlled: notesProp !== undefined });
  outside.current = { onNotesChange, onSaveNote, onMonthChange, onTear, onSelectDay, controlled: notesProp !== undefined };

  React.useEffect(() => {
    if (!loadNoteFont || typeof document === "undefined" || document.getElementById("toc-note-font")) return;
    const link = document.createElement("link");
    link.id = "toc-note-font";
    link.rel = "stylesheet";
    link.href = NOTE_FONT_URL;
    document.head.appendChild(link);
  }, [loadNoteFont]);

  const firstRun = React.useRef(true);
  React.useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    outside.current.onMonthChange?.(new Date(base.getFullYear(), base.getMonth() + index, 1));
  }, [index, base]);

  const handleTorn = React.useCallback(
    (idx: number) => {
      if (state.current.index !== idx) return;
      setIndex(idx + 1);
      setFallers((list) => (list.includes(idx) ? list : [...list, idx]));
      setTorn((n) => n + 1);
      setEntering(null);
      outside.current.onTear?.(new Date(base.getFullYear(), base.getMonth() + idx, 1));
    },
    [base],
  );
  const handleFallen = React.useCallback((idx: number) => setFallers((list) => list.filter((i) => i !== idx)), []);

  const tearOff = React.useCallback((fast?: boolean) => {
    if (state.current.zoomKey) return;
    handles.current.get(state.current.index)?.tear(fast);
  }, []);
  const putBack = React.useCallback(() => {
    if (state.current.zoomKey) return;
    const target = state.current.index - 1;
    setIndex(target);
    setEntering(target);
    setFallers((list) => list.filter((i) => i !== target));
    setTorn((n) => Math.max(0, n - 1));
  }, []);

  React.useEffect(() => {
    if (!queue.current) return;
    const id = window.setTimeout(() => {
      if (queue.current > 0) {
        queue.current -= 1;
        tearOff(true);
      } else if (queue.current < 0) {
        queue.current += 1;
        putBack();
      }
    }, 95);
    return () => window.clearTimeout(id);
  }, [index, tearOff, putBack]);

  const travel = React.useCallback(
    (delta: number) => {
      if (!delta || state.current.zoomKey || queue.current) return;
      if (Math.abs(delta) > 14) {
        setIndex((i) => i + delta);
        setTorn((n) => Math.max(0, n + delta));
        return;
      }
      if (delta > 0) {
        queue.current = delta - 1;
        tearOff(delta > 1);
      } else {
        queue.current = delta + 1;
        putBack();
      }
    },
    [tearOff, putBack],
  );
  const jumpToMonth = React.useCallback(
    (month: number) => {
      const current = new Date(base.getFullYear(), base.getMonth() + state.current.index, 1);
      travel(month - current.getMonth());
    },
    [base, travel],
  );
  const goToday = () => {
    setPicked(todayKey);
    travel((now.getFullYear() - vy) * 12 + (now.getMonth() - vm));
    outside.current.onSelectDay?.(todayKey);
  };

  const openDay = React.useCallback((key: string, pin?: boolean) => {
    if (state.current.zoomKey || queue.current) return;
    const existing = state.current.notes[key];
    setPicked(key);
    setZoomKey(key);
    setZoomOpen(true);
    setLeaving(false);
    setDraft(pin ? (existing ? { ...existing } : { text: "", color: getColorForDate(key) }) : null);
    setFresh(!existing && !!pin);
    outside.current.onSelectDay?.(key);
  }, []);
  const onDay = React.useCallback((key: string) => openDay(key), [openDay]);

  const closeZoom = React.useCallback((save: boolean) => {
    const { zoomKey: key, zoomOpen: open, draft: current, notes: all } = state.current;
    if (!key || !open) return;
    if (save) {
      const next = { ...all };
      const hasContent = Boolean(current && current.text.trim());
      if (hasContent && current) {
        next[key] = { text: current.text.trim(), color: current.color ?? getColorForDate(key) };
      } else {
        delete next[key];
      }
      if (!outside.current.controlled) setInnerNotes(next);
      outside.current.onNotesChange?.(next);
      outside.current.onSaveNote?.(key, hasContent && current ? next[key] : null, next);
      setDraft(null);

      // Trigger Big Flame Celebration on the calendar
      if (hasContent) {
        const currentCount = streak?.count ?? 0;
        const nextStreakCount = Math.max(1, streak?.isActive ? currentCount : currentCount + 1);
        setCelebration({ show: true, count: nextStreakCount });
        later(() => {
          setCelebration(null);
        }, 2600);
      }
    } else {
      setDraft(null);
    }
    setZoomOpen(false);
    setFresh(false);
    setLeaving(false);
    later(() => {
      setZoomKey(null);
      root.current?.querySelector<HTMLElement>(`[data-toc-day="${key}"]`)?.focus({ preventScroll: true });
    }, 740);
  }, []);

  const onSave = React.useCallback(() => closeZoom(true), [closeZoom]);
  const onCancel = React.useCallback(() => {
    if (state.current.draft) {
      setDraft(null);
    } else {
      closeZoom(false);
    }
  }, [closeZoom]);

  const onPin = React.useCallback(() => {
    if (!state.current.zoomOpen) return;
    const key = state.current.zoomKey;
    if (!key) return;
    const existing = state.current.notes[key];
    setDraft(existing ? { ...existing } : { text: "", color: getColorForDate(key) });
    setFresh(!existing);
  }, []);

  const onRemove = React.useCallback(() => {
    const key = state.current.zoomKey;
    if (!key) return;
    const next = { ...state.current.notes };
    delete next[key];
    if (!outside.current.controlled) setInnerNotes(next);
    outside.current.onNotesChange?.(next);
    outside.current.onSaveNote?.(key, null, next);
    setDraft(null);
    setZoomOpen(false);
    later(() => {
      setZoomKey(null);
      root.current?.querySelector<HTMLElement>(`[data-toc-day="${key}"]`)?.focus({ preventScroll: true });
    }, 740);
  }, []);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && state.current.zoomKey) {
      e.stopPropagation();
      if (draft) setDraft(null);
      else closeZoom(false);
    }
  };

  const monthNotes = Object.keys(notes)
    .filter((k) => k.startsWith(monthPrefix) && notes[k]?.text?.trim())
    .sort()
    .map((key) => ({ key, day: dayOfKey(key), note: notes[key] }));
  const onTodayView = todayKey.startsWith(monthPrefix);
  const layers = Array.from(new Set([...fallers.filter((i) => i < index), index, index + 1]));
  const stubs = Math.min(torn, STUB_SHAPES.length);

  return (
    <div
      {...props}
      ref={root}
      onKeyDown={onKeyDown}
      className={cn("toc-root relative mx-auto w-full max-w-[880px] select-none rounded-[34px] border border-border bg-muted p-2.5 text-foreground shadow-[0_40px_80px_-50px_rgba(0,0,0,.5)] min-[760px]:p-3", className)}
      style={{ fontFamily, ["--toc-accent" as string]: accent, ["--toc-note-font" as string]: noteFontFamily, ...style }}
    >
      <style>{STYLES}</style>
      <div className="grid gap-2.5 min-[760px]:grid-cols-[minmax(0,292px)_minmax(0,1fr)] min-[760px]:gap-3">
        {/* side panel */}
        <aside
          className="relative flex flex-col overflow-hidden rounded-[25px] p-4 text-white min-[760px]:p-5"
          style={{ background: `linear-gradient(162deg, color-mix(in srgb, ${accent} 86%, #fff) 0%, ${accent} 44%, color-mix(in srgb, ${accent} 76%, #000) 100%)`, boxShadow: "inset 0 1px 0 rgba(255,255,255,.28), inset 0 0 0 1px rgba(255,255,255,.08)" }}
        >
          <span aria-hidden className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full" style={{ background: "radial-gradient(closest-side, rgba(255,255,255,.3), rgba(255,255,255,0))" }} />
          <div className="relative flex h-7 items-center justify-between text-[11.5px] font-semibold uppercase tracking-[.16em] text-white/[0.85]">
            <span>
              {names.monthsShort[vm]} {vy}
            </span>
            <div className="flex items-center gap-2">
              {streak && streak.count > 0 && (
                <span className={cn("flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold shadow-xs", streak.isActive ? "bg-amber-400 text-stone-900" : "bg-white/20 text-white/60 grayscale")}>
                  🔥 {streak.count}
                </span>
              )}
              {!onTodayView && (
                <button type="button" onClick={goToday} className="toc-side-btn rounded-full bg-white/[0.15] px-3 py-1 text-[11.5px] font-semibold normal-case tracking-normal text-white">
                  Hari Ini
                </button>
              )}
            </div>
          </div>

          <div className="relative mt-1 flex items-center gap-4 min-[760px]:mt-5 min-[760px]:flex-col min-[760px]:gap-0">
            <div key={selectedKey} className="toc-big text-[84px] min-[760px]:text-[136px]">
              {selectedDay}
            </div>
            <div className="min-w-0 min-[760px]:mt-3 min-[760px]:text-center">
              <p className="truncate text-[17px] font-medium uppercase tracking-[.2em] min-[760px]:text-[18px]">{names.weekdaysLong[selectedWeekday]}</p>
              <p className="mt-0.5 text-[12.5px] text-white/75 min-[760px]:hidden">{onTodayView && selectedKey === todayKey ? "Hari Ini" : names.monthsLong[vm]} • {monthNotes.length} catatan</p>
            </div>
          </div>

          <div className="relative mt-auto hidden pt-5 min-[760px]:block">
            <p className="text-[13.5px] font-semibold">Catatan Kalender</p>
            {monthNotes.length ? (
              <ul className="mt-1.5 space-y-0.5">
                {monthNotes.slice(0, 3).map(({ key, day, note }) => (
                  <li key={key}>
                    <button type="button" onClick={() => openDay(key)} className="toc-side-btn -mx-1.5 flex w-[calc(100%+12px)] items-center gap-2 rounded-lg px-1.5 py-1 text-left text-[12.5px] text-white/90">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ background: NOTE_COLORS[note.color ?? "yellow"][1], boxShadow: "0 1px 2px rgba(0,0,0,.25)" }} />
                      <span className="w-5 shrink-0 font-semibold tabular-nums">{pad2(day)}</span>
                      <span className="truncate italic">{note.text || "Catatan kosong"}</span>
                    </button>
                  </li>
                ))}
                {monthNotes.length > 3 && <li className="px-0 pt-0.5 text-[12px] text-white/[0.65]">+{monthNotes.length - 3} lainnya</li>}
              </ul>
            ) : (
              <p className="mt-1.5 text-[12.5px] italic text-white/70">Belum ada catatan di {names.monthsLong[vm]}.</p>
            )}
          </div>

          <button
            type="button"
            onClick={() => openDay(selectedKey, true)}
            className="toc-side-btn relative mt-3 flex items-center justify-between rounded-none border-b border-white/70 pb-2 pt-1 text-left text-[13.5px] italic text-white min-[760px]:mt-4"
            style={{ background: "transparent" }}
          >
            {notes[selectedKey] ? "Ubah catatan" : "Catat di tanggal"} {selectedDay}
            <span className="grid h-6 w-6 place-items-center rounded-full border border-white/90 text-[12px] not-italic">
              <Plus weight="bold" />
            </span>
          </button>

          {monthNotes.length >= 15 && (
            <button
              type="button"
              onClick={() =>
                openMonthlyPdfReport({
                  year: vy,
                  month: vm,
                  monthName: names.monthsLong[vm],
                  entries: monthNotes,
                })
              }
              className="toc-side-btn relative mt-2.5 flex w-full items-center justify-between rounded-xl border border-white/35 bg-white/15 px-3 py-2 text-left text-[13px] font-semibold text-white transition hover:bg-white/25"
            >
              <span>Laporan PDF ({monthNotes.length} hari)</span>
              <FileText className="h-4 w-4 shrink-0" weight="bold" />
            </button>
          )}
        </aside>

        {/* pad */}
        <div className="relative pb-3 pr-2">
          <div className="relative isolate h-[404px] min-[760px]:h-[478px]">
            {[4, 3, 2, 1].map((i) => (
              <span
                key={i}
                aria-hidden
                className="absolute inset-x-0 bottom-0 top-3 rounded-[3px] border border-border bg-card"
                style={{ transform: `translate(${i * 1.9}px, ${i * 3}px) rotate(${i % 2 ? 0.22 : -0.16}deg)`, boxShadow: i === 4 ? "0 14px 22px -12px rgba(0,0,0,.4)" : undefined }}
              />
            ))}

            {layers.map((idx) => {
              const m = new Date(base.getFullYear(), base.getMonth() + idx, 1);
              const role: Role = idx < index ? "falling" : idx === index ? "top" : "under";
              const isTop = role === "top";
              return (
                <SheetLayer
                  key={idx}
                  ref={(h) => {
                    if (h) handles.current.set(idx, h);
                    else handles.current.delete(idx);
                  }}
                  idx={idx}
                  role={role}
                  enter={entering === idx}
                  hint={idx === 0}
                  locked={!!zoomKey}
                  stubShape={STUB_SHAPES[torn % STUB_SHAPES.length]}
                  loose={<SheetFace year={m.getFullYear()} month={m.getMonth()} weekStartsOn={weekStartsOn} names={names} todayKey={todayKey} selectedKey={isTop ? selectedKey : ""} notes={notes} prayers={prayers} interactive={false} zoomKey={null} zoomOpen={false} draft={null} fresh={false} leaving={false} onDay={onDay} onJump={jumpToMonth} onDraft={setDraft} onPin={onPin} onSave={onSave} onCancel={onCancel} onRemove={onRemove} />}
                  onTorn={handleTorn}
                  onFallen={handleFallen}
                >
                  <SheetFace
                    year={m.getFullYear()}
                    month={m.getMonth()}
                    weekStartsOn={weekStartsOn}
                    names={names}
                    todayKey={todayKey}
                    selectedKey={isTop ? selectedKey : ""}
                    notes={notes}
                    prayers={prayers}
                    interactive={isTop && !zoomKey}
                    zoomKey={isTop ? zoomKey : null}
                    zoomOpen={isTop && zoomOpen}
                    draft={isTop ? draft : null}
                    fresh={isTop && fresh}
                    leaving={isTop && leaving}
                    onDay={onDay}
                    onJump={jumpToMonth}
                    onDraft={setDraft}
                    onPin={onPin}
                    onSave={onSave}
                    onCancel={onCancel}
                    onRemove={onRemove}
                  />
                </SheetLayer>
              );
            })}

            {/* what is left of the sheets that were torn off */}
            <div aria-hidden className="pointer-events-none absolute inset-x-0" style={{ top: STRIP - 2, height: STUB_H, zIndex: 22, filter: "drop-shadow(0 1px 1px rgba(0,0,0,.3))" }}>
              {Array.from({ length: stubs }, (_, i) => (
                <span key={i} className="absolute inset-0 bg-card" style={{ clipPath: STUB_SHAPES[i], opacity: 1 - i * 0.12 }} />
              ))}
            </div>

            {/* binding */}
            <div
              className="absolute inset-x-0 top-0 flex items-center justify-between rounded-t-[11px] px-2"
              style={{ height: STRIP, zIndex: 25, background: `linear-gradient(180deg, color-mix(in srgb, ${accent} 84%, #fff), ${accent} 55%, color-mix(in srgb, ${accent} 80%, #000))`, boxShadow: "inset 0 1px 0 rgba(255,255,255,.4), 0 2px 4px rgba(0,0,0,.22)" }}
            >
              <button type="button" className="toc-strip-btn" aria-label="Put the last sheet back" title="Kembali ke lembar sebelumnya" disabled={!!zoomKey} onClick={() => putBack()}>
                <CaretLeft weight="bold" />
              </button>
              <span aria-hidden className="flex items-center gap-10 min-[760px]:gap-16">
                {[0, 1].map((i) => (
                  <span key={i} className="h-2.5 w-2.5 rounded-full" style={{ background: "radial-gradient(circle at 35% 30%, #fff, #c9ccd3 45%, #7d818a)", boxShadow: "0 1px 1.5px rgba(0,0,0,.4)" }} />
                ))}
              </span>
              <button type="button" className="toc-strip-btn" aria-label="Tear off this month" title="Robek lembar bulan ini" disabled={!!zoomKey} onClick={() => tearOff()}>
                <CaretRight weight="bold" />
              </button>
            </div>

            {/* Big Flame Celebration directly on the Calendar Pad */}
            {celebration && celebration.show && (
              <div
                className="absolute inset-x-0 bottom-0 top-[30px] z-30 flex flex-col items-center justify-center pointer-events-none select-none animate-in zoom-in-75 fade-in duration-300"
              >
                {/* Big Animated 3D Glowing Flame */}
                <div className="relative flex items-center justify-center">
                  <span
                    className="absolute h-36 w-36 rounded-full blur-2xl opacity-75 animate-pulse pointer-events-none"
                    style={{ background: "radial-gradient(circle, #f59e0b 0%, #ef4444 70%, transparent 100%)" }}
                  />
                  <span className="relative text-7xl sm:text-8xl drop-shadow-[0_15px_30px_rgba(239,68,68,0.75)] animate-bounce">
                    🔥
                  </span>
                </div>

                {/* Badge text below flame - Clean without black background */}
                <div className="mt-3 flex flex-col items-center rounded-2xl bg-stone-900/90 dark:bg-stone-950/95 border border-amber-400/60 px-5 py-2.5 shadow-2xl backdrop-blur-md text-center">
                  <span className="text-base sm:text-lg font-black tracking-wider text-amber-400 uppercase drop-shadow-xs">
                    {celebration.count} HARI STREAK!
                  </span>
                  <span className="text-xs font-semibold text-stone-200 mt-0.5">
                    Catatan Berhasil Disimpan ✨
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default TearOffCalendar;
