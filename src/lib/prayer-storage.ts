import type { DailyPrayerRecord, Prayer30DayStats, PrayerTimeKey } from "@/types/journal"
import { formatDateKey, getTodayKey } from "@/lib/journal-storage"

export const STORAGE_PRAYERS_KEY = "jurnalmee_prayer_records"

export interface PrayerTimeConfig {
  key: PrayerTimeKey
  name: string
  arabic: string
  subtitle: string
  timeEst: string
  rakaat: number
  color: string
  badgeBg: string
  badgeText: string
  iconType: "sunrise" | "sun" | "cloud-sun" | "sunset" | "moon"
}

export const PRAYER_TIMES: PrayerTimeConfig[] = [
  {
    key: "subuh",
    name: "Subuh",
    arabic: "الفجر",
    subtitle: "Fajar Cahaya Pertama",
    timeEst: "04:25 WIB",
    rakaat: 2,
    color: "from-sky-500/20 to-indigo-500/20 text-sky-600 dark:text-sky-400 border-sky-300 dark:border-sky-800",
    badgeBg: "bg-sky-50 dark:bg-sky-950/50",
    badgeText: "text-sky-700 dark:text-sky-300",
    iconType: "sunrise",
  },
  {
    key: "dzuhur",
    name: "Dzuhur",
    arabic: "الظهر",
    subtitle: "Tengah Hari Matahari Tergelincir",
    timeEst: "11:55 WIB",
    rakaat: 4,
    color: "from-amber-500/20 to-yellow-500/20 text-amber-600 dark:text-amber-400 border-amber-300 dark:border-amber-800",
    badgeBg: "bg-amber-50 dark:bg-amber-950/50",
    badgeText: "text-amber-700 dark:text-amber-300",
    iconType: "sun",
  },
  {
    key: "ashar",
    name: "Ashar",
    arabic: "العصر",
    subtitle: "Sore Menjelang Petang",
    timeEst: "15:15 WIB",
    rakaat: 4,
    color: "from-orange-500/20 to-amber-500/20 text-orange-600 dark:text-orange-400 border-orange-300 dark:border-orange-800",
    badgeBg: "bg-orange-50 dark:bg-orange-950/50",
    badgeText: "text-orange-700 dark:text-orange-300",
    iconType: "cloud-sun",
  },
  {
    key: "maghrib",
    name: "Maghrib",
    arabic: "المغرب",
    subtitle: "Matahari Terbenam ke Ufuk",
    timeEst: "18:05 WIB",
    rakaat: 3,
    color: "from-rose-500/20 to-purple-500/20 text-rose-600 dark:text-rose-400 border-rose-300 dark:border-rose-800",
    badgeBg: "bg-rose-50 dark:bg-rose-950/50",
    badgeText: "text-rose-700 dark:text-rose-300",
    iconType: "sunset",
  },
  {
    key: "isya",
    name: "Isya",
    arabic: "العشاء",
    subtitle: "Malam Hening & Beristirahat",
    timeEst: "19:20 WIB",
    rakaat: 4,
    color: "from-indigo-500/20 to-slate-500/20 text-indigo-600 dark:text-indigo-400 border-indigo-300 dark:border-indigo-800",
    badgeBg: "bg-indigo-50 dark:bg-indigo-950/50",
    badgeText: "text-indigo-700 dark:text-indigo-300",
    iconType: "moon",
  },
]

/**
 * Hitung jumlah sholat yang sudah dikerjakan (0 - 5) pada 1 hari
 */
export function getDailyPrayerPoints(record?: DailyPrayerRecord | null): number {
  if (!record) return 0
  let count = 0
  if (record.subuh) count++
  if (record.dzuhur) count++
  if (record.ashar) count++
  if (record.maghrib) count++
  if (record.isya) count++
  return count
}

/**
 * Hitung statistik Bekal Ibadah 30 hari ke belakang dari refDate (default hari ini)
 * Target maksimum: 30 hari x 5 waktu = 150 kali
 * Rumus: (Total Sholat Dikerjakan / 150) * 100%
 */
export function calculate30DayPrayerStats(
  records: Record<string, DailyPrayerRecord>,
  refDate: Date = new Date()
): Prayer30DayStats {
  const TARGET = 150
  let totalCompleted = 0
  let perfectDaysCount = 0
  let activeDaysCount = 0

  // Buat array 30 hari mundur
  const dates: string[] = []
  for (let i = 29; i >= 0; i--) {
    const d = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate() - i)
    dates.push(formatDateKey(d))
  }

  const startDateKey = dates[0]
  const endDateKey = dates[dates.length - 1]

  for (const dateKey of dates) {
    const r = records[dateKey]
    if (r) {
      const pts = getDailyPrayerPoints(r)
      totalCompleted += pts
      if (pts >= 5) perfectDaysCount++
      if (pts > 0) activeDaysCount++
    }
  }

  // Hitung persentase dibulatkan ke 1 angka desimal
  const rawPercentage = (totalCompleted / TARGET) * 100
  const percentage = Math.min(100, Math.round(rawPercentage * 10) / 10)

  const formattedPercentage =
    percentage % 1 === 0 ? `${Math.round(percentage)}%` : `${percentage.toFixed(1)}%`

  // Aturan warna & tingkatan sesuai prompt:
  // 80% – 100%: Hijau / Emas (Sangat Baik)
  // 50% – 79%: Kuning / Biru (Cukup Baik, terus tingkatkan)
  // Di bawah 50%: Abu-abu / Oranye lembut (Pengingat untuk lebih konsisten)
  let status: "excellent" | "good" | "need_improvement"
  let badgeText: string
  let motivationalMessage: string
  let colorTheme: Prayer30DayStats["colorTheme"]

  if (percentage >= 80) {
    status = "excellent"
    badgeText = "Sangat Baik"
    colorTheme = {
      badge: "bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700",
      bar: "from-emerald-500 via-teal-400 to-amber-400",
      ring: "border-emerald-500",
      text: "text-emerald-600 dark:text-emerald-400",
    }
    motivationalMessage =
      percentage === 100
        ? "Alhamdulillah, bekal 30 harimu penuh! Pertahankan istiqomahnya."
        : "Masya Allah, bekal ibadahmu sangat terjaga dengan baik! Sedikit lagi menuju 100% sempurna."
  } else if (percentage >= 50) {
    status = "good"
    badgeText = "Cukup Baik"
    colorTheme = {
      badge: "bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700",
      bar: "from-amber-500 via-yellow-400 to-blue-400",
      ring: "border-amber-500",
      text: "text-amber-600 dark:text-amber-400",
    }
    motivationalMessage =
      "Bekal ibadahmu cukup baik! Yuk terus tingkatkan agar semakin mantap dan istiqomah."
  } else {
    status = "need_improvement"
    badgeText = "Perlu Konsistensi"
    colorTheme = {
      badge: "bg-stone-100 text-stone-700 border-stone-300 dark:bg-stone-900 dark:text-stone-300 dark:border-stone-700",
      bar: "from-orange-400 via-stone-400 to-stone-500",
      ring: "border-stone-400",
      text: "text-orange-600 dark:text-orange-400",
    }
    motivationalMessage =
      percentage > 0
        ? "Setiap sujud adalah awal yang berharga. Jangan patah semangat, mari perbaiki sholat hari demi hari."
        : "Mulailah hari ini dengan satu waktu sholat. Bekal terbaik selalu dimulai dari langkah pertama."
  }

  return {
    totalCompleted,
    targetTotal: TARGET,
    percentage,
    formattedPercentage,
    status,
    badgeText,
    colorTheme,
    motivationalMessage,
    perfectDaysCount,
    activeDaysCount,
    startDateKey,
    endDateKey,
  }
}

/**
 * Generate sampel data sholat 30 hari yang realistis jika pengguna baru pertama kali membuka
 */
export function generateDefaultPrayerRecords(refDate: Date = new Date()): Record<string, DailyPrayerRecord> {
  const records: Record<string, DailyPrayerRecord> = {}

  // Buat data 30 hari ke belakang dengan variasi sholat
  for (let i = 29; i >= 0; i--) {
    const d = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate() - i)
    const key = formatDateKey(d)

    if (i === 0) {
      // Hari ini: isi Subuh & Dzuhur sebagai awalan natural
      records[key] = {
        dateKey: key,
        subuh: true,
        dzuhur: true,
        ashar: false,
        maghrib: false,
        isya: false,
        updatedAt: new Date().toISOString(),
      }
    } else if (i <= 5) {
      // 5 hari terakhir: rajin 5 waktu
      records[key] = {
        dateKey: key,
        subuh: true,
        dzuhur: true,
        ashar: true,
        maghrib: true,
        isya: true,
        updatedAt: new Date().toISOString(),
      }
    } else if (i % 7 === 0) {
      // Hari libur / weekend: 4 waktu
      records[key] = {
        dateKey: key,
        subuh: true,
        dzuhur: true,
        ashar: false,
        maghrib: true,
        isya: true,
        updatedAt: new Date().toISOString(),
      }
    } else if (i % 4 === 0) {
      // Terlewat 1 waktu
      records[key] = {
        dateKey: key,
        subuh: true,
        dzuhur: true,
        ashar: true,
        maghrib: true,
        isya: false,
        updatedAt: new Date().toISOString(),
      }
    } else {
      // Umumnya lengkap
      records[key] = {
        dateKey: key,
        subuh: true,
        dzuhur: true,
        ashar: true,
        maghrib: true,
        isya: true,
        updatedAt: new Date().toISOString(),
      }
    }
  }

  return records
}

/**
 * Muat data absen sholat dari localStorage
 */
export function loadPrayerRecords(): Record<string, DailyPrayerRecord> {
  if (typeof window === "undefined") {
    return generateDefaultPrayerRecords()
  }

  try {
    const raw = localStorage.getItem(STORAGE_PRAYERS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === "object") {
        return parsed
      }
    }
    const defaults = generateDefaultPrayerRecords()
    localStorage.setItem(STORAGE_PRAYERS_KEY, JSON.stringify(defaults))
    return defaults
  } catch (err) {
    console.error("Gagal membaca prayer records:", err)
    return generateDefaultPrayerRecords()
  }
}

/**
 * Simpan data absen sholat ke localStorage
 */
export function savePrayerRecords(records: Record<string, DailyPrayerRecord>): void {
  try {
    localStorage.setItem(STORAGE_PRAYERS_KEY, JSON.stringify(records))
  } catch (err) {
    console.error("Gagal menyimpan prayer records:", err)
  }
}
