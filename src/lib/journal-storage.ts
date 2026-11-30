import type { CalendarNotes } from "@/components/ui/tear-off-calendar"
import type { DailyJournalDetail, ExpenseCategory, MoodType, PaymentMethod } from "@/types/journal"

const STORAGE_NOTES_KEY = "jurnalmee_calendar_notes"
const STORAGE_DETAILS_KEY = "jurnalmee_journal_details"
const STORAGE_ACCENT_KEY = "jurnalmee_accent_color"

export const DEFAULT_ACCENT = "#ff3d4a" // Crimson Tear-Off
export const ACCENT_PRESETS = [
  { name: "Crimson Red", value: "#ff3d4a", bg: "bg-[#ff3d4a]" },
  { name: "Emerald Forest", value: "#10b981", bg: "bg-[#10b981]" },
  { name: "Deep Indigo", value: "#6366f1", bg: "bg-[#6366f1]" },
  { name: "Amber Ochre", value: "#f59e0b", bg: "bg-[#f59e0b]" },
  { name: "Rose Quartz", value: "#ec4899", bg: "bg-[#ec4899]" },
]

export const MOODS: { type: MoodType; label: string; emoji: string; color: string }[] = [
  { type: "happy", label: "Bahagia & Bersyukur", emoji: "✨", color: "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950 dark:text-amber-300" },
  { type: "productive", label: "Fokus & Produktif", emoji: "🎯", color: "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300" },
  { type: "calm", label: "Tenang & Santai", emoji: "🍃", color: "bg-teal-100 text-teal-800 border-teal-300 dark:bg-teal-950 dark:text-teal-300" },
  { type: "excited", label: "Semangat Membara", emoji: "🔥", color: "bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950 dark:text-rose-300" },
  { type: "tired", label: "Lelah Butuh Rehat", emoji: "☕", color: "bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-950 dark:text-orange-300" },
  { type: "sad", label: "Perlu Refleksi Diri", emoji: "🌧️", color: "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950 dark:text-blue-300" },
]

export const EXPENSE_CATEGORIES: {
  id: ExpenseCategory
  label: string
  emoji: string
  color: string
}[] = [
  { id: "food", label: "Makanan & Minuman", emoji: "🍔", color: "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950 dark:text-amber-300" },
  { id: "transport", label: "Transportasi", emoji: "🛵", color: "bg-blue-100 text-blue-900 border-blue-300 dark:bg-blue-950 dark:text-blue-300" },
  { id: "shopping", label: "Belanja & Kebutuhan", emoji: "🛒", color: "bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-950 dark:text-purple-300" },
  { id: "bills", label: "Tagihan & Utilitas", emoji: "⚡", color: "bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950 dark:text-rose-300" },
  { id: "entertainment", label: "Hiburan & Hobi", emoji: "🎬", color: "bg-pink-100 text-pink-900 border-pink-300 dark:bg-pink-950 dark:text-pink-300" },
  { id: "health", label: "Kesehatan", emoji: "💊", color: "bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300" },
  { id: "other", label: "Lainnya", emoji: "📦", color: "bg-stone-100 text-stone-900 border-stone-300 dark:bg-stone-800 dark:text-stone-300" },
]

export const PAYMENT_METHODS: { id: PaymentMethod; label: string; icon: string }[] = [
  { id: "qris", label: "QRIS / E-Wallet", icon: "QrCode" },
  { id: "cash", label: "Tunai (Cash)", icon: "Banknote" },
  { id: "transfer", label: "Transfer Bank", icon: "ArrowLeftRight" },
  { id: "card", label: "Kartu Debit/Kredit", icon: "CreditCard" },
]

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount)
}

// High quality, verified Unsplash photos for journal memories
export const PRESET_PHOTOS = [
  {
    url: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1000&q=80",
    caption: "Pemandangan alam yang menyegarkan pikiran",
  },
  {
    url: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=1000&q=80",
    caption: "Sesi produktif coding dan journaling",
  },
  {
    url: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1000&q=80",
    caption: "Secangkir kopi hangat di pagi hari",
  },
  {
    url: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=1000&q=80",
    caption: "Membaca buku inspiratif sebelum tidur",
  },
  {
    url: "https://images.unsplash.com/photo-1470240731273-7821a6eeb6bd?auto=format&fit=crop&w=1000&q=80",
    caption: "Matahari terbit menyambut hari baru yang penuh harapan",
  },
]

export function getTodayKey(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

export function formatDateKey(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

export interface StreakInfo {
  count: number
  isActive: boolean
}

/**
 * Menghitung streak harian (consecutive days) berdasarkan tanggal kalender catatan.
 * Aturan:
 * 1. Menghitung jumlah hari berurutan berdasarkan tanggal yang memiliki catatan.
 * 2. Menyala (isActive = true): Jika hari ini sudah diisi, ATAU belum diisi hari ini tetapi catatan kemarin terisi.
 * 3. Redup/Padam (isActive = false, count = 0): Jika kemarin kosong dan hari ini juga belum diisi.
 * 4. Jika user kembali mengisi catatan setelah sempat libur/putus, api menyala kembali dari 1.
 */
export function calculateDailyStreak(notes: CalendarNotes, refDate = new Date()): StreakInfo {
  if (!notes || typeof notes !== "object") {
    return { count: 0, isActive: false }
  }

  const hasNote = (date: Date): boolean => {
    const key = formatDateKey(date)
    const note = notes[key]
    return Boolean(note && typeof note.text === "string" && note.text.trim().length > 0)
  }

  const today = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate())
  const yesterday = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate() - 1)

  const todayHasNote = hasNote(today)
  const yesterdayHasNote = hasNote(yesterday)

  // Redup / Padam: user melewatkan 1 hari penuh tanpa catatan (kemarin kosong dan hari ini belum diisi)
  if (!todayHasNote && !yesterdayHasNote) {
    return { count: 0, isActive: false }
  }

  // Mulai hitung mundur berurutan: dari hari ini jika hari ini terisi, atau dari kemarin jika hari ini belum terisi
  let count = 0
  const checkDate = todayHasNote ? new Date(today) : new Date(yesterday)

  while (hasNote(checkDate)) {
    count += 1
    checkDate.setDate(checkDate.getDate() - 1)
  }

  return { count, isActive: true }
}

export function formatHumanDate(key: string): string {
  try {
    const parts = key.split("-")
    if (parts.length !== 3) return key
    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
    return new Intl.DateTimeFormat("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date)
  } catch {
    return key
  }
}

export function loadInitialData(): {
  notes: CalendarNotes
  details: Record<string, DailyJournalDetail>
  accent: string
} {
  const todayKey = getTodayKey()
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, "0")

  const defaultNotes: CalendarNotes = {
    [`${y}-${m}-01`]: { text: "Awal bulan baru, semangat baru! 🚀", color: "mint" },
    [`${y}-${m}-05`]: { text: "Review target bulanan & olahraga 🏃‍♂️", color: "yellow" },
    [`${y}-${m}-12`]: { text: "Family dinner & quality time 🍲", color: "pink" },
    [`${y}-${m}-18`]: { text: "Workshop tech & beli buku 📚", color: "sky" },
    [`${y}-${m}-22`]: { text: "Santai sore & ide proyek baru 💡", color: "peach" },
    [`${y}-${m}-27`]: { text: "Refleksi diri & jalan-jalan malam 🌙", color: "lavender" },
    [todayKey]: { text: "Tulis refleksi & catat pengeluaran di JurnalMee ✨", color: "peach" },
  }

  const defaultDetails: Record<string, DailyJournalDetail> = {
    [todayKey]: {
      dateKey: todayKey,
      title: "Langkah Pertama Memulai Jurnal Keseharian & Keuangan",
      content: "Hari ini saya mulai mendokumentasikan setiap proses kecil dalam hidup, termasuk menjaga catatan pengeluaran harian agar lebih bijak dalam mengatur keuangan. Belajar konsisten itu menantang, tapi sangat bermakna.",
      mood: "happy",
      gratitude: [
        "Bangun dengan tubuh sehat dan bugar",
        "Menyelesaikan pekerjaan tepat waktu tanpa kendala",
        "Menikmati secangkir kopi hangat di teras rumah",
      ],
      habits: [
        { id: "h1", title: "Minum 2 Liter Air", completed: true, icon: "Droplets" },
        { id: "h2", title: "Membaca 15 Menit", completed: true, icon: "BookOpen" },
        { id: "h3", title: "Olahraga / Jalan Santai", completed: false, icon: "Activity" },
        { id: "h4", title: "Meditasi / Refleksi Malam", completed: true, icon: "Sparkles" },
      ],
      expenses: [
        { id: "e1", title: "Kopi Susu & Roti Sarapan", amount: 28000, category: "food", paymentMethod: "qris", time: "08:15" },
        { id: "e2", title: "Bensin Motor Shell", amount: 35000, category: "transport", paymentMethod: "cash", time: "12:30" },
        { id: "e3", title: "Makan Siang Nasi Padang", amount: 25000, category: "food", paymentMethod: "qris", time: "13:00" },
      ],
      photos: [
        {
          id: "p1",
          url: PRESET_PHOTOS[0].url,
          caption: PRESET_PHOTOS[0].caption,
          createdAt: new Date().toISOString(),
        },
        {
          id: "p2",
          url: PRESET_PHOTOS[1].url,
          caption: PRESET_PHOTOS[1].caption,
          createdAt: new Date().toISOString(),
        },
      ],
      photoUrl: PRESET_PHOTOS[0].url,
      photoCaption: PRESET_PHOTOS[0].caption,
      tags: ["Mindfulness", "Produktivitas", "Syukur", "Keuangan"],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  }

  if (typeof window === "undefined") {
    return { notes: defaultNotes, details: defaultDetails, accent: DEFAULT_ACCENT }
  }

  try {
    const rawNotes = localStorage.getItem(STORAGE_NOTES_KEY)
    const rawDetails = localStorage.getItem(STORAGE_DETAILS_KEY)
    const rawAccent = localStorage.getItem(STORAGE_ACCENT_KEY)

    const notes = rawNotes ? JSON.parse(rawNotes) : defaultNotes
    const details = rawDetails ? JSON.parse(rawDetails) : defaultDetails
    const accent = rawAccent || DEFAULT_ACCENT

    return { notes, details, accent }
  } catch (e) {
    console.error("Gagal memuat local storage:", e)
    return { notes: defaultNotes, details: defaultDetails, accent: DEFAULT_ACCENT }
  }
}

export function saveNotesToStorage(notes: CalendarNotes) {
  try {
    localStorage.setItem(STORAGE_NOTES_KEY, JSON.stringify(notes))
  } catch (e) {
    console.error("Gagal menyimpan notes:", e)
  }
}

export function saveDetailsToStorage(details: Record<string, DailyJournalDetail>) {
  try {
    localStorage.setItem(STORAGE_DETAILS_KEY, JSON.stringify(details))
  } catch (e) {
    console.error("Gagal menyimpan journal details:", e)
  }
}

export function saveAccentToStorage(accent: string) {
  try {
    localStorage.setItem(STORAGE_ACCENT_KEY, accent)
  } catch (e) {
    console.error("Gagal menyimpan accent color:", e)
  }
}
