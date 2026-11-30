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

export interface DailyJournalDetail {
  dateKey: string // YYYY-MM-DD
  title?: string
  content?: string
  mood?: MoodType
  gratitude?: string[]
  habits?: HabitItem[]
  expenses?: ExpenseItem[]
  photos?: PhotoItem[]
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
