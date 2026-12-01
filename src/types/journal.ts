import type { CalendarNotes } from "@/components/ui/tear-off-calendar"

export type MoodType = "happy" | "calm" | "productive" | "tired" | "sad" | "excited"

export type ExpenseCategory =
  | "food"
  | "transport"
  | "shopping"
  | "bills"
  | "entertainment"
  | "health"
  | "other"

export type PaymentMethod = "qris" | "cash" | "transfer" | "card"

export interface ExpenseItem {
  id: string
  title: string
  amount: number
  category: ExpenseCategory
  paymentMethod?: PaymentMethod
  time?: string
}

export interface HabitItem {
  id: string
  title: string
  completed: boolean
  icon: string
}

export interface PhotoItem {
  id: string
  url: string
  caption?: string
  createdAt?: string
}

export type PrayerTimeKey = "subuh" | "dzuhur" | "ashar" | "maghrib" | "isya"

export interface DailyPrayerRecord {
  dateKey: string // YYYY-MM-DD
  subuh: boolean
  dzuhur: boolean
  ashar: boolean
  maghrib: boolean
  isya: boolean
  updatedAt?: string
}

export interface Prayer30DayStats {
  totalCompleted: number // out of 150
  targetTotal: number // 150
  percentage: number // 0 - 100
  formattedPercentage: string // "100%", "85.3%", "0%"
  status: "excellent" | "good" | "need_improvement"
  badgeText: string
  colorTheme: {
    badge: string
    bar: string
    ring: string
    text: string
  }
  motivationalMessage: string
  perfectDaysCount: number
  activeDaysCount: number
  startDateKey: string
  endDateKey: string
}

export interface DailyJournalDetail {
  dateKey: string // YYYY-MM-DD
  title?: string
  content?: string
  mood?: MoodType
  gratitude?: string[]
  habits?: HabitItem[]
  expenses?: ExpenseItem[]
  photos?: PhotoItem[]
  prayers?: DailyPrayerRecord
  photoUrl?: string
  photoCaption?: string
  tags?: string[]
  createdAt: string
  updatedAt: string
}

export interface JournalState {
  notes: CalendarNotes
  details: Record<string, DailyJournalDetail>
  accentColor: string
  streak: number
}
