import * as React from "react"
import {
  Sunrise,
  Sun,
  SunMedium,
  Sunset,
  Moon,
  CheckCircle2,
  Circle,
  Sparkles,
  Trophy,
  CalendarDays,
  RotateCcw,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  Info,
  Flame,
} from "lucide-react"
import confetti from "canvas-confetti"
import type { DailyPrayerRecord, PrayerTimeKey } from "@/types/journal"
import {
  PRAYER_TIMES,
  calculate30DayPrayerStats,
  getDailyPrayerPoints,
  savePrayerRecords,
} from "@/lib/prayer-storage"
import { formatHumanDate, getTodayKey } from "@/lib/journal-storage"

interface DailyPrayerSectionProps {
  dateKey: string // YYYY-MM-DD
  prayers: Record<string, DailyPrayerRecord>
  onUpdatePrayers: (newRecords: Record<string, DailyPrayerRecord>) => void
  accentColor?: string
  onSelectDate?: (dateKey: string) => void
}

export const DailyPrayerSection: React.FC<DailyPrayerSectionProps> = ({
  dateKey,
  prayers,
  onUpdatePrayers,
  accentColor = "#10b981",
  onSelectDate,
}) => {
  const [showHistory, setShowHistory] = React.useState(false)

  // Ambil record sholat untuk tanggal yang sedang dipilih
  const currentRecord: DailyPrayerRecord = prayers[dateKey] || {
    dateKey,
    subuh: false,
    dzuhur: false,
    ashar: false,
    maghrib: false,
    isya: false,
  }

  const dailyPoints = getDailyPrayerPoints(currentRecord)
  const isToday = dateKey === getTodayKey()

  // Statistik siklus 30 hari
  const stats = React.useMemo(() => {
    // Hitung berdasarkan hari ini
    return calculate30DayPrayerStats(prayers)
  }, [prayers])

  // Toggle checklist satu waktu sholat tanpa menimpa yang lain
  const handleToggle = (key: PrayerTimeKey) => {
    const nextVal = !currentRecord[key]
    const updatedRecord: DailyPrayerRecord = {
      ...currentRecord,
      dateKey,
      [key]: nextVal,
      updatedAt: new Date().toISOString(),
    }

    const nextPrayers = {
      ...prayers,
      [dateKey]: updatedRecord,
    }

    onUpdatePrayers(nextPrayers)
    savePrayerRecords(nextPrayers)

    // Efek jika hari ini menjadi lengkap 5/5
    const newPoints = getDailyPrayerPoints(updatedRecord)
    if (newPoints === 5 && dailyPoints < 5) {
      try {
        confetti({
          particleCount: 65,
          spread: 80,
          origin: { y: 0.6 },
          colors: ["#10b981", "#34d399", "#f59e0b", "#ffd700", "#6366f1"],
        })
      } catch {
        // ignore
      }
    }
  }

  // Tandai semua sholat hari ini (5/5)
  const handleMarkAll = () => {
    const updatedRecord: DailyPrayerRecord = {
      dateKey,
      subuh: true,
      dzuhur: true,
      ashar: true,
      maghrib: true,
      isya: true,
      updatedAt: new Date().toISOString(),
    }

    const nextPrayers = {
      ...prayers,
      [dateKey]: updatedRecord,
    }

    onUpdatePrayers(nextPrayers)
    savePrayerRecords(nextPrayers)

    try {
      confetti({
        particleCount: 80,
        spread: 90,
        origin: { y: 0.55 },
        colors: ["#10b981", "#3b82f6", "#f59e0b", "#ffd700"],
      })
    } catch {
      // ignore
    }
  }

  // Reset checklist tanggal terpilih
  const handleResetDay = () => {
    const updatedRecord: DailyPrayerRecord = {
      dateKey,
      subuh: false,
      dzuhur: false,
      ashar: false,
      maghrib: false,
      isya: false,
      updatedAt: new Date().toISOString(),
    }

    const nextPrayers = {
      ...prayers,
      [dateKey]: updatedRecord,
    }

    onUpdatePrayers(nextPrayers)
    savePrayerRecords(nextPrayers)
  }

  // Ikon helper
  const renderIcon = (type: string, active: boolean) => {
    const iconClass = `h-5 w-5 transition-transform ${active ? "scale-110" : "opacity-70"}`
    switch (type) {
      case "sunrise":
        return <Sunrise className={iconClass} />
      case "sun":
        return <Sun className={iconClass} />
      case "cloud-sun":
        return <SunMedium className={iconClass} />
      case "sunset":
        return <Sunset className={iconClass} />
      case "moon":
        return <Moon className={iconClass} />
      default:
        return <Sparkles className={iconClass} />
    }
  }

  // Array 30 hari ke belakang untuk rekap
  const thirtyDaysList = React.useMemo(() => {
    const list: { key: string; points: number; record?: DailyPrayerRecord }[] = []
    const today = new Date()
    for (let i = 0; i < 30; i++) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i)
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, "0")
      const day = String(d.getDate()).padStart(2, "0")
      const k = `${y}-${m}-${day}`
      const rec = prayers[k]
      list.push({
        key: k,
        points: getDailyPrayerPoints(rec),
        record: rec,
      })
    }
    return list
  }, [prayers])

  return (
    <div className="space-y-6">
      {/* ------------------------------------------------------------- */}
      {/* 1. KARTU BEKAL IBADAH (SIKLUS 30 HARI) DENGAN PROGRESS BAR    */}
      {/* ------------------------------------------------------------- */}
      <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-5 sm:p-7 shadow-sm transition-all hover:shadow-md">
        {/* Glow ambient background dekoratif */}
        <div
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full opacity-20 blur-3xl transition-colors"
          style={{
            background:
              stats.percentage >= 80
                ? "radial-gradient(circle, #10b981 0%, transparent 70%)"
                : stats.percentage >= 50
                ? "radial-gradient(circle, #f59e0b 0%, transparent 70%)"
                : "radial-gradient(circle, #f97316 0%, transparent 70%)",
          }}
        />

        {/* Top Header Card */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border/70">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary border border-primary/20 shadow-xs">
              <Sparkles className="h-6 w-6 text-emerald-500 dark:text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif text-lg sm:text-xl font-bold tracking-tight text-foreground">
                  Bekal Ibadah (30 Hari)
                </h3>
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${stats.colorTheme.badge}`}
                >
                  {stats.badgeText}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Target 30 Hari: 150 Waktu Sholat • Evaluasi Siklus Berjalan
              </p>
            </div>
          </div>

          {/* Big Percentage Display */}
          <div className="flex items-baseline gap-1.5 bg-muted/40 rounded-2xl px-4 py-2 border border-border/80">
            <span className="text-xs text-muted-foreground font-semibold">Capaian:</span>
            <span
              className={`font-serif text-2xl sm:text-3xl font-extrabold tracking-tight ${stats.colorTheme.text}`}
            >
              {stats.formattedPercentage}
            </span>
          </div>
        </div>

        {/* Dynamic Progress Bar */}
        <div className="mt-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-muted-foreground flex items-center gap-1.5">
              <span>Terkumpul:</span>
              <strong className="text-foreground text-sm font-bold">
                {stats.totalCompleted}
              </strong>
              <span>/ 150 kali sholat</span>
            </span>
            <span className="text-muted-foreground">
              {stats.totalCompleted >= 150 ? (
                <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCheck className="h-3.5 w-3.5" /> Target Terpenuhi!
                </span>
              ) : (
                `Sisa ${150 - stats.totalCompleted} waktu lagi`
              )}
            </span>
          </div>

          {/* Bar Container */}
          <div className="relative h-4 w-full overflow-hidden rounded-full bg-muted/80 p-0.5 border border-border/80">
            <div
              className={`h-full rounded-full bg-gradient-to-r transition-all duration-700 ease-out ${stats.colorTheme.bar}`}
              style={{ width: `${Math.max(stats.percentage, stats.totalCompleted > 0 ? 3 : 0)}%` }}
            />
          </div>
        </div>

        {/* Motivational Message */}
        <div className="mt-4 rounded-2xl bg-muted/40 border border-border/60 p-3.5 text-xs sm:text-sm text-foreground/90 flex items-start gap-3">
          <span className="text-lg leading-none shrink-0 mt-0.5">
            {stats.percentage >= 80 ? "✨" : stats.percentage >= 50 ? "🌱" : "🤲"}
          </span>
          <div className="flex-1 leading-relaxed">
            <p className="font-medium italic text-foreground">
              &ldquo;{stats.motivationalMessage}&rdquo;
            </p>
          </div>
        </div>

        {/* Summary Badges & Stats Row */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-4 border-t border-border/60 text-xs">
          <div className="rounded-2xl border border-border/60 bg-muted/20 p-2.5">
            <div className="text-[11px] text-muted-foreground">Total Sholat</div>
            <div className="text-base font-bold text-foreground mt-0.5">
              {stats.totalCompleted} <span className="text-xs font-normal text-muted-foreground">/ 150</span>
            </div>
          </div>
          <div className="rounded-2xl border border-border/60 bg-muted/20 p-2.5">
            <div className="text-[11px] text-muted-foreground">Hari Sempurna (5/5)</div>
            <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
              {stats.perfectDaysCount} <span className="text-xs font-normal text-muted-foreground">Hari</span>
            </div>
          </div>
          <div className="rounded-2xl border border-border/60 bg-muted/20 p-2.5">
            <div className="text-[11px] text-muted-foreground">Hari Ada Sholat</div>
            <div className="text-base font-bold text-foreground mt-0.5">
              {stats.activeDaysCount} <span className="text-xs font-normal text-muted-foreground">/ 30 Hari</span>
            </div>
          </div>
          <div className="rounded-2xl border border-border/60 bg-muted/20 p-2.5">
            <div className="text-[11px] text-muted-foreground">Poin Tanggal Ini</div>
            <div className="text-base font-bold text-foreground mt-0.5">
              {dailyPoints} <span className="text-xs font-normal text-muted-foreground">/ 5 Poin</span>
            </div>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 2. CHECKLIST ABSEN SHOLAT 5 WAKTU (HARIAN)                    */}
      {/* ------------------------------------------------------------- */}
      <div className="rounded-3xl border border-border bg-card p-5 sm:p-7 shadow-sm">
        {/* Header Tanggal & Poin Harian */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-border/70">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-serif text-lg sm:text-xl font-bold tracking-tight text-foreground">
                Absen Sholat 5 Waktu
              </h3>
              {isToday && (
                <span className="rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 text-[10.5px] font-bold">
                  Hari Ini
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              📅 {formatHumanDate(dateKey)} • Centang setiap selesai menunaikan sholat
            </p>
          </div>

          {/* Daily Points Badge & Quick Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-3 py-1 text-xs font-bold text-foreground">
              <span>{dailyPoints} / 5 Poin Ibadah</span>
              <span className="flex gap-1">
                {[1, 2, 3, 4, 5].map((idx) => (
                  <span
                    key={idx}
                    className={`h-2 w-2 rounded-full transition-all ${
                      idx <= dailyPoints
                        ? "bg-emerald-500 ring-2 ring-emerald-500/20"
                        : "bg-muted-foreground/30"
                    }`}
                  />
                ))}
              </span>
            </div>

            {/* Quick Mark All */}
            {dailyPoints < 5 ? (
              <button
                type="button"
                onClick={handleMarkAll}
                className="flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 transition-all cursor-pointer active:scale-95"
                title="Tandai semua 5 sholat selesai untuk tanggal ini"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Centang Semua</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleResetDay}
                className="flex items-center gap-1 rounded-full border border-border bg-muted/50 hover:bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground transition-all cursor-pointer active:scale-95"
                title="Reset centang sholat untuk tanggal ini"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* 5 Waktu Sholat Cards / Interactive Grid */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {PRAYER_TIMES.map((prayer) => {
            const isCompleted = Boolean(currentRecord[prayer.key])

            return (
              <div
                key={prayer.key}
                onClick={() => handleToggle(prayer.key)}
                className={`group relative flex flex-col justify-between rounded-2xl border p-4 transition-all duration-200 cursor-pointer select-none active:scale-[0.98] ${
                  isCompleted
                    ? "border-emerald-500/60 bg-emerald-500/[0.07] dark:bg-emerald-950/30 shadow-xs"
                    : "border-border/80 bg-card hover:border-foreground/30 hover:bg-muted/30"
                }`}
              >
                <div>
                  {/* Top Header of Card */}
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
                        isCompleted
                          ? "bg-emerald-500 text-white border-emerald-500 shadow-xs"
                          : "bg-muted text-muted-foreground border-border group-hover:text-foreground"
                      }`}
                    >
                      {renderIcon(prayer.iconType, isCompleted)}
                    </div>

                    {/* Custom Checkbox Toggle */}
                    <div
                      className={`flex h-6 w-6 items-center justify-center rounded-full border transition-all ${
                        isCompleted
                          ? "bg-emerald-500 text-white border-emerald-500 scale-105"
                          : "border-muted-foreground/40 bg-background group-hover:border-foreground/60"
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <Circle className="h-3.5 w-3.5 text-transparent" />
                      )}
                    </div>
                  </div>

                  {/* Title & Arabic */}
                  <div className="mt-3">
                    <div className="flex items-baseline justify-between">
                      <h4 className="font-bold text-sm text-foreground tracking-tight">
                        {prayer.name}
                      </h4>
                      <span className="font-serif text-xs text-muted-foreground font-semibold">
                        {prayer.arabic}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
                      {prayer.subtitle}
                    </p>
                  </div>
                </div>

                {/* Bottom Card: Rakaat, Time & Points */}
                <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between text-[11px]">
                  <span className="text-muted-foreground font-medium">
                    {prayer.rakaat} Rakaat
                  </span>
                  <span
                    className={`font-bold transition-colors ${
                      isCompleted
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-muted-foreground/60"
                    }`}
                  >
                    {isCompleted ? "+1 Poin" : "0 Poin"}
                  </span>
                </div>
              </div>
            )
          })}
        </div>

        {/* ------------------------------------------------------------- */}
        {/* 3. REKAP / RIWAYAT 30 HARI TOGGLE                            */}
        {/* ------------------------------------------------------------- */}
        <div className="mt-6 pt-5 border-t border-border/70">
          <button
            type="button"
            onClick={() => setShowHistory(!showHistory)}
            className="flex w-full items-center justify-between rounded-xl p-2 text-xs font-bold text-foreground hover:bg-muted/50 transition-colors"
          >
            <span className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-primary" />
              <span>Rekap Harian Sholat (30 Hari Terakhir)</span>
              <span className="rounded-full bg-muted px-2 py-0.5 text-[10.5px] font-normal text-muted-foreground">
                {stats.perfectDaysCount} hari penuh 5/5
              </span>
            </span>
            <span className="text-muted-foreground flex items-center gap-1">
              <span>{showHistory ? "Sembunyikan" : "Tampilkan Detail"}</span>
              {showHistory ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </span>
          </button>

          {showHistory && (
            <div className="mt-4 space-y-2 animate-in fade-in duration-200">
              <p className="text-[11.5px] text-muted-foreground">
                Klik tanggal mana saja di bawah untuk membuka dan mengubah checklist sholat pada hari tersebut:
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2 pt-2">
                {thirtyDaysList.map((item) => {
                  const isSelected = item.key === dateKey
                  const isFull = item.points === 5
                  const dParts = item.key.split("-")
                  const displayDate = `${dParts[2]}/${dParts[1]}`

                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => onSelectDate && onSelectDate(item.key)}
                      className={`flex flex-col items-start p-2.5 rounded-xl border text-left transition-all ${
                        isSelected
                          ? "border-primary bg-primary/10 ring-2 ring-primary/20"
                          : "border-border/70 bg-card hover:bg-muted/40"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between text-[11px]">
                        <span className="font-semibold text-foreground">{displayDate}</span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                            isFull
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                              : item.points > 0
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {item.points}/5
                        </span>
                      </div>

                      {/* 5 mini dots */}
                      <div className="mt-2 flex items-center gap-1 w-full justify-between">
                        {["subuh", "dzuhur", "ashar", "maghrib", "isya"].map((t) => {
                          const done = Boolean(item.record?.[t as PrayerTimeKey])
                          return (
                            <span
                              key={t}
                              title={t}
                              className={`h-1.5 w-1.5 rounded-full ${
                                done ? "bg-emerald-500" : "bg-stone-300 dark:bg-stone-700"
                              }`}
                            />
                          )
                        })}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
