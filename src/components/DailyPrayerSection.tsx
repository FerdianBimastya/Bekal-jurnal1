import * as React from "react"
import {
  Sunrise,
  Sun,
  SunMedium,
  Sunset,
  Moon,
  CheckCircle2,
  Sparkles,
  CalendarDays,
  RotateCcw,
  CheckCheck,
  ChevronDown,
  ChevronUp,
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
  accentColor = "#ff3d4a",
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
          particleCount: 50,
          spread: 70,
          origin: { y: 0.6 },
          colors: [accentColor, "#ffd700", "#38bdf8", "#ec4899", "#ffffff"],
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
        particleCount: 65,
        spread: 80,
        origin: { y: 0.55 },
        colors: [accentColor, "#ffd700", "#38bdf8", "#ffffff"],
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
    const iconClass = `h-4 w-4 sm:h-5 sm:w-5 transition-transform ${active ? "scale-105" : "opacity-80"}`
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
    <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-border bg-card p-3.5 sm:p-6 shadow-sm transition-all hover:shadow-md">
      {/* Glow ambient background dekoratif yang tersinkronisasi dengan accentColor */}
      <div
        className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full opacity-25 blur-3xl transition-all duration-500"
        style={{
          background: `radial-gradient(circle, ${accentColor} 0%, transparent 70%)`,
        }}
      />

      {/* ------------------------------------------------------------- */}
      {/* HEADER RINGKAS & TERSINKRONISASI TEMA                          */}
      {/* ------------------------------------------------------------- */}
      <div className="flex items-center justify-between gap-2.5 pb-3 sm:pb-4 border-b border-border/60">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-xl sm:rounded-2xl border shrink-0 transition-colors duration-300"
            style={{
              backgroundColor: `${accentColor}18`,
              color: accentColor,
              borderColor: `${accentColor}35`,
            }}
          >
            <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <h3 className="font-serif text-base sm:text-xl font-bold tracking-tight text-foreground">
                Bekal Ibadah
              </h3>
              <span
                className="inline-flex items-center rounded-full border px-2 py-0.2 sm:px-2.5 sm:py-0.5 text-[10px] sm:text-[11px] font-bold transition-colors duration-300"
                style={{
                  backgroundColor: `${accentColor}14`,
                  color: accentColor,
                  borderColor: `${accentColor}40`,
                }}
              >
                {stats.badgeText}
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5">
              {stats.totalCompleted} dari 150 sholat (Siklus 30 Hari)
            </p>
          </div>
        </div>

        {/* Big percentage & points badge sinkron dengan accentColor */}
        <div className="flex flex-col items-end shrink-0">
          <div className="flex items-baseline gap-1">
            <span
              className="font-serif text-xl sm:text-2xl font-extrabold tracking-tight transition-colors duration-300"
              style={{ color: accentColor }}
            >
              {stats.formattedPercentage}
            </span>
          </div>
          <span className="text-[10px] sm:text-[11px] text-muted-foreground font-medium">
            Hari ini: <strong style={{ color: accentColor }}>{dailyPoints}/5</strong>
          </span>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* PROGRESS BAR SINKRON WARNA                                     */}
      {/* ------------------------------------------------------------- */}
      <div className="mt-3 sm:mt-4 space-y-1.5">
        <div className="relative h-2.5 sm:h-3 w-full overflow-hidden rounded-full bg-muted/80 p-0.5 border border-border/70">
          <div
            className="h-full rounded-full transition-all duration-700 ease-out shadow-xs"
            style={{
              background: `linear-gradient(90deg, ${accentColor}b3, ${accentColor})`,
              width: `${Math.max(stats.percentage, stats.totalCompleted > 0 ? 3 : 0)}%`,
            }}
          />
        </div>

        {/* Motivational Quote (1-baris bersih) */}
        <p className="text-[11px] sm:text-xs text-muted-foreground italic truncate">
          &ldquo;{stats.motivationalMessage}&rdquo;
        </p>

        {/* Desktop Quick Stats Grid */}
        <div className="hidden sm:grid sm:grid-cols-4 gap-2 pt-2 text-xs">
          <div className="rounded-xl border border-border/50 bg-muted/20 p-2">
            <div className="text-[11px] text-muted-foreground">Total Sholat</div>
            <div className="text-sm font-bold text-foreground mt-0.5">
              {stats.totalCompleted} <span className="text-xs font-normal text-muted-foreground">/ 150</span>
            </div>
          </div>
          <div className="rounded-xl border border-border/50 bg-muted/20 p-2">
            <div className="text-[11px] text-muted-foreground">Hari Lengkap (5/5)</div>
            <div className="text-sm font-bold mt-0.5" style={{ color: accentColor }}>
              {stats.perfectDaysCount} Hari
            </div>
          </div>
          <div className="rounded-xl border border-border/50 bg-muted/20 p-2">
            <div className="text-[11px] text-muted-foreground">Hari Ada Sholat</div>
            <div className="text-sm font-bold text-foreground mt-0.5">
              {stats.activeDaysCount} / 30
            </div>
          </div>
          <div className="rounded-xl border border-border/50 bg-muted/20 p-2">
            <div className="text-[11px] text-muted-foreground">Poin Tanggal Ini</div>
            <div className="text-sm font-bold text-foreground mt-0.5">
              {dailyPoints} / 5 Poin
            </div>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* CHECKLIST SHOLAT 5 WAKTU (TERSIMPAN & SINKRON WARNA TEMA)     */}
      {/* ------------------------------------------------------------- */}
      <div className="mt-4 pt-3.5 border-t border-border/60">
        {/* Subheader Tanggal & Action Button */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-1.5 min-w-0">
            <h4 className="font-bold text-xs sm:text-sm text-foreground truncate">
              {isToday ? "Sholat Hari Ini" : formatHumanDate(dateKey)}
            </h4>
            {isToday && (
              <span
                className="rounded-full px-1.5 py-0.2 text-[9.5px] font-bold shrink-0 transition-colors duration-300"
                style={{
                  backgroundColor: `${accentColor}18`,
                  color: accentColor,
                }}
              >
                Hari ini
              </span>
            )}
          </div>

          {/* Quick Mark All / Reset */}
          <div className="flex items-center gap-1 shrink-0">
            {dailyPoints < 5 ? (
              <button
                type="button"
                onClick={handleMarkAll}
                className="flex items-center gap-1 rounded-full border px-2 sm:px-2.5 py-0.5 text-[10.5px] sm:text-xs font-bold transition-all cursor-pointer active:scale-95 shadow-2xs"
                style={{
                  backgroundColor: `${accentColor}18`,
                  borderColor: `${accentColor}40`,
                  color: accentColor,
                }}
                title="Tandai semua 5 sholat hari ini"
              >
                <CheckCheck className="h-3 w-3" />
                <span>Semua</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleResetDay}
                className="flex items-center gap-1 rounded-full border border-border bg-muted/40 hover:bg-muted px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground hover:text-foreground transition-all cursor-pointer active:scale-95"
                title="Reset centang sholat hari ini"
              >
                <RotateCcw className="h-2.5 w-2.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* 5 Waktu Sholat: 5 Kolom Sejajar Rapi di Mobile Maupun Desktop */}
        <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
          {PRAYER_TIMES.map((prayer) => {
            const isCompleted = Boolean(currentRecord[prayer.key])

            return (
              <button
                key={prayer.key}
                type="button"
                onClick={() => handleToggle(prayer.key)}
                className={`group relative flex flex-col items-center justify-between rounded-xl sm:rounded-2xl border p-2 sm:p-3 text-center transition-all duration-200 cursor-pointer select-none active:scale-95 min-h-[76px] sm:min-h-[96px] ${
                  isCompleted
                    ? "shadow-xs"
                    : "border-border/70 bg-card hover:border-foreground/30 hover:bg-muted/40"
                }`}
                style={
                  isCompleted
                    ? {
                        borderColor: `${accentColor}80`,
                        backgroundColor: `${accentColor}14`,
                      }
                    : undefined
                }
              >
                {/* Icon with Check indicator */}
                <div className="relative">
                  <div
                    className={`flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-lg sm:rounded-xl border transition-colors ${
                      isCompleted
                        ? "text-white shadow-xs"
                        : "bg-muted/80 text-muted-foreground border-border group-hover:text-foreground"
                    }`}
                    style={
                      isCompleted
                        ? {
                            backgroundColor: accentColor,
                            borderColor: accentColor,
                            color: "#ffffff",
                          }
                        : undefined
                    }
                  >
                    {renderIcon(prayer.iconType, isCompleted)}
                  </div>

                  {/* Micro Badge Check */}
                  {isCompleted && (
                    <span
                      className="absolute -bottom-1 -right-1 flex h-3.5 w-3.5 sm:h-4 sm:w-4 items-center justify-center rounded-full text-white shadow-xs"
                      style={{ backgroundColor: accentColor }}
                    >
                      <CheckCircle2 className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    </span>
                  )}
                </div>

                {/* Prayer Name & Rakaat */}
                <div className="mt-1.5 sm:mt-2 w-full">
                  <span
                    className={`block text-[11px] sm:text-xs font-bold tracking-tight truncate ${
                      isCompleted ? "font-extrabold" : "text-foreground"
                    }`}
                    style={isCompleted ? { color: accentColor } : undefined}
                  >
                    {prayer.name}
                  </span>
                  <span className="block text-[9.5px] sm:text-[10.5px] text-muted-foreground/80 mt-0.2">
                    {prayer.rakaat} Rkt
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* REKAP 30 HARI (TERLIPAT RAPI, SINKRON TEMA)                   */}
      {/* ------------------------------------------------------------- */}
      <div className="mt-3.5 pt-2.5 border-t border-border/50">
        <button
          type="button"
          onClick={() => setShowHistory(!showHistory)}
          className="flex w-full items-center justify-between rounded-lg p-1 text-[11px] sm:text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5" style={{ color: accentColor }} />
            <span>Lihat Riwayat 30 Hari</span>
            <span className="text-[10px] text-muted-foreground/80 font-normal">
              ({stats.perfectDaysCount} hari 5/5)
            </span>
          </span>
          <span className="flex items-center gap-0.5 text-[10.5px]">
            <span>{showHistory ? "Tutup" : "Buka"}</span>
            {showHistory ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </span>
        </button>

        {showHistory && (
          <div className="mt-2.5 space-y-2 animate-in fade-in duration-200">
            <p className="text-[10.5px] text-muted-foreground">
              Pilih tanggal untuk melihat dan mengubah checklist sholat:
            </p>

            <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-10 gap-1 pt-1 max-h-48 overflow-y-auto pr-1">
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
                    className={`flex flex-col items-center justify-center p-1.5 rounded-lg border text-center transition-all ${
                      isSelected
                        ? "border-primary bg-primary/10 ring-1 ring-primary/30"
                        : "border-border/60 bg-card hover:bg-muted/40"
                    }`}
                  >
                    <span className="text-[10px] font-semibold text-foreground">{displayDate}</span>
                    <span
                      className="text-[9px] font-bold px-1 rounded mt-0.5"
                      style={
                        isFull
                          ? { backgroundColor: `${accentColor}25`, color: accentColor }
                          : item.points > 0
                          ? { backgroundColor: `${accentColor}12`, color: accentColor }
                          : undefined
                      }
                    >
                      {item.points}/5
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
