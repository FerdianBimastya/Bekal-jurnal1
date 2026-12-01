import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js"
import type { CalendarNotes, CalendarNote } from "@/components/ui/tear-off-calendar"
import type { DailyJournalDetail, DailyPrayerRecord } from "@/types/journal"
import { getDailyPrayerPoints } from "@/lib/prayer-storage"

const LOCAL_URL_KEY = "jurnalmee_supabase_url"
const LOCAL_ANON_KEY = "jurnalmee_supabase_anon_key"

/**
 * Mengambil Supabase URL (dari .env atau localStorage)
 */
export function getSupabaseUrl(): string {
  if (typeof window !== "undefined") {
    const local = localStorage.getItem(LOCAL_URL_KEY)
    if (local && local.trim().length > 0) return local.trim()
  }
  return (import.meta.env.VITE_SUPABASE_URL || "").trim()
}

/**
 * Mengambil Supabase Anon Key (dari .env atau localStorage)
 */
export function getSupabaseAnonKey(): string {
  if (typeof window !== "undefined") {
    const local = localStorage.getItem(LOCAL_ANON_KEY)
    if (local && local.trim().length > 0) return local.trim()
  }
  return (import.meta.env.VITE_SUPABASE_ANON_KEY || "").trim()
}

/**
 * Menyimpan kredensial Supabase secara lokal (jika user mengisinya via modal UI)
 */
export function saveSupabaseConfig(url: string, anonKey: string): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(LOCAL_URL_KEY, url.trim())
    localStorage.setItem(LOCAL_ANON_KEY, anonKey.trim())
    _supabaseClient = null // Reset cached client
  }
}

/**
 * Periksa apakah Supabase sudah dikonfigurasi dengan URL & Anon Key yang valid
 */
export function isSupabaseConfigured(): boolean {
  const url = getSupabaseUrl()
  const key = getSupabaseAnonKey()
  return Boolean(url && key && url.startsWith("https://") && key.length > 20)
}

let _supabaseClient: SupabaseClient | null = null

/**
 * Mengambil instance Supabase Client
 */
export function getSupabase(): SupabaseClient | null {
  if (_supabaseClient) return _supabaseClient

  const url = getSupabaseUrl()
  const anonKey = getSupabaseAnonKey()

  if (!url || !anonKey || !url.startsWith("https://")) {
    return null
  }

  try {
    _supabaseClient = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
    return _supabaseClient
  } catch (err) {
    console.error("Gagal menginisialisasi Supabase client:", err)
    return null
  }
}

/* -------------------------------------------------------------------------- */
/* AUTENTIKASI: GOOGLE, EMAIL/PASSWORD & LOGOUT                               */
/* -------------------------------------------------------------------------- */

export async function signInWithGoogle() {
  const client = getSupabase()
  if (!client) throw new Error("Supabase belum dikonfigurasi dengan URL dan Anon Key.")

  const { data, error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: typeof window !== "undefined" ? window.location.origin : undefined,
    },
  })
  if (error) throw error
  return data
}

export async function signInWithEmail(email: string, pass: string) {
  const client = getSupabase()
  if (!client) throw new Error("Supabase belum dikonfigurasi dengan URL dan Anon Key.")

  const { data, error } = await client.auth.signInWithPassword({
    email,
    password: pass,
  })
  if (error) throw error
  return data
}

export async function signUpWithEmail(email: string, pass: string, fullName?: string) {
  const client = getSupabase()
  if (!client) throw new Error("Supabase belum dikonfigurasi dengan URL dan Anon Key.")

  const { data, error } = await client.auth.signUp({
    email,
    password: pass,
    options: {
      data: {
        full_name: fullName || email.split("@")[0],
      },
    },
  })
  if (error) throw error
  return data
}

export async function signOutUser() {
  const client = getSupabase()
  if (client) {
    await client.auth.signOut()
  }
}

export async function getCurrentUser(): Promise<User | null> {
  const client = getSupabase()
  if (!client) return null
  const { data } = await client.auth.getUser()
  return data.user
}

/* -------------------------------------------------------------------------- */
/* CLOUD SYNC: ABSEN SHOLAT (PRAYER LOGS)                                      */
/* -------------------------------------------------------------------------- */

export async function syncPrayersFromCloud(userId: string): Promise<Record<string, DailyPrayerRecord> | null> {
  const client = getSupabase()
  if (!client) return null

  try {
    const { data, error } = await client
      .from("prayer_logs")
      .select("*")
      .eq("user_id", userId)

    if (error) throw error
    if (!data) return {}

    const records: Record<string, DailyPrayerRecord> = {}
    for (const row of data) {
      records[row.prayer_date] = {
        dateKey: row.prayer_date,
        subuh: Boolean(row.subuh),
        dzuhur: Boolean(row.dzuhur),
        ashar: Boolean(row.ashar),
        maghrib: Boolean(row.maghrib),
        isya: Boolean(row.isya),
        updatedAt: row.updated_at,
      }
    }
    return records
  } catch (err) {
    console.error("Gagal sync sholat dari Supabase:", err)
    return null
  }
}

export async function savePrayerToCloud(userId: string, record: DailyPrayerRecord): Promise<void> {
  const client = getSupabase()
  if (!client) return

  try {
    const points = getDailyPrayerPoints(record)
    await client.from("prayer_logs").upsert(
      {
        user_id: userId,
        prayer_date: record.dateKey,
        subuh: record.subuh,
        dzuhur: record.dzuhur,
        ashar: record.ashar,
        maghrib: record.maghrib,
        isya: record.isya,
        daily_points: points,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,prayer_date" }
    )
  } catch (err) {
    console.error("Gagal menyimpan sholat ke Supabase:", err)
  }
}

/* -------------------------------------------------------------------------- */
/* CLOUD SYNC: CATATAN KALENDER (CALENDAR NOTES)                              */
/* -------------------------------------------------------------------------- */

export async function syncNotesFromCloud(userId: string): Promise<CalendarNotes | null> {
  const client = getSupabase()
  if (!client) return null

  try {
    const { data, error } = await client
      .from("calendar_notes")
      .select("*")
      .eq("user_id", userId)

    if (error) throw error
    if (!data) return {}

    const notes: CalendarNotes = {}
    for (const row of data) {
      notes[row.date_key] = {
        text: row.note_text,
        color: row.note_color as any,
      }
    }
    return notes
  } catch (err) {
    console.error("Gagal sync notes dari Supabase:", err)
    return null
  }
}

export async function saveNoteToCloud(userId: string, dateKey: string, note: CalendarNote | null): Promise<void> {
  const client = getSupabase()
  if (!client) return

  try {
    if (!note || !note.text.trim()) {
      await client.from("calendar_notes").delete().match({ user_id: userId, date_key: dateKey })
    } else {
      await client.from("calendar_notes").upsert(
        {
          user_id: userId,
          date_key: dateKey,
          note_text: note.text,
          note_color: note.color || "yellow",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,date_key" }
      )
    }
  } catch (err) {
    console.error("Gagal menyimpan note ke Supabase:", err)
  }
}

/* -------------------------------------------------------------------------- */
/* CLOUD SYNC: DETAIL JURNAL (PENGELUARAN, FOTO, MOOD)                        */
/* -------------------------------------------------------------------------- */

export async function syncDetailsFromCloud(userId: string): Promise<Record<string, DailyJournalDetail> | null> {
  const client = getSupabase()
  if (!client) return null

  try {
    const { data, error } = await client
      .from("journal_details")
      .select("*")
      .eq("user_id", userId)

    if (error) throw error
    if (!data) return {}

    const details: Record<string, DailyJournalDetail> = {}
    for (const row of data) {
      details[row.date_key] = row.data as DailyJournalDetail
    }
    return details
  } catch (err) {
    console.error("Gagal sync journal details dari Supabase:", err)
    return null
  }
}

export async function saveDetailToCloud(userId: string, detail: DailyJournalDetail): Promise<void> {
  const client = getSupabase()
  if (!client) return

  try {
    await client.from("journal_details").upsert(
      {
        user_id: userId,
        date_key: detail.dateKey,
        data: detail,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,date_key" }
    )
  } catch (err) {
    console.error("Gagal menyimpan journal detail ke Supabase:", err)
  }
}
