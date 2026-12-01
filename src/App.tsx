import * as React from "react"
import {
  BookOpen,
  CalendarDays,
  Camera,
  Compass,
  Flame,
  Moon,
  Palette,
  Search,
  Sparkles,
  Sun,
  Trophy,
  CheckCircle2,
  Download,
  Wallet,
  Cloud,
  User as UserIcon,
} from "lucide-react"
import confetti from "canvas-confetti"
import { TearOffCalendar, type CalendarNote, type CalendarNotes, type NoteColor } from "@/components/ui/tear-off-calendar"
import { PhotoMemorySection } from "@/components/PhotoMemorySection"
import { DailyExpensesSection } from "@/components/DailyExpensesSection"
import { DailyPrayerSection } from "@/components/DailyPrayerSection"
import { FinanceOverview } from "@/components/FinanceOverview"
import { ArchiveMemoriesSection } from "@/components/ArchiveMemoriesSection"
import { AuthModal } from "@/components/AuthModal"
import type { User } from "@supabase/supabase-js"
import type { DailyJournalDetail, DailyPrayerRecord, ExpenseItem, PhotoItem } from "@/types/journal"
import {
  getCurrentUser,
  getSupabase,
  saveDetailToCloud,
  saveNoteToCloud,
  savePrayerToCloud,
  syncDetailsFromCloud,
  syncNotesFromCloud,
  syncPrayersFromCloud,
} from "@/lib/supabase"
import {
  loadPrayerRecords,
  savePrayerRecords,
  calculate30DayPrayerStats,
} from "@/lib/prayer-storage"
import {
  ACCENT_PRESETS,
  DEFAULT_ACCENT,
  calculateDailyStreak,
  formatHumanDate,
  formatRupiah,
  getTodayKey,
  loadInitialData,
  saveAccentToStorage,
  saveDetailsToStorage,
  saveNotesToStorage,
} from "@/lib/journal-storage"

export default function App() {
  const initial = React.useMemo(() => loadInitialData(), [])
  const [notes, setNotes] = React.useState<CalendarNotes>(initial.notes)
  const [details, setDetails] = React.useState<Record<string, DailyJournalDetail>>(initial.details)
  const [prayers, setPrayers] = React.useState<Record<string, DailyPrayerRecord>>(() => loadPrayerRecords())
  const [accent, setAccent] = React.useState<string>(initial.accent || DEFAULT_ACCENT)
  const [selectedDateKey, setSelectedDateKey] = React.useState<string>(getTodayKey())
  const [isDarkMode, setIsDarkMode] = React.useState<boolean>(false)
  const [activeTab, setActiveTab] = React.useState<"calendar" | "finance" | "history">("calendar")
  const [toastMessage, setToastMessage] = React.useState<string | null>(null)
  const toastTimerRef = React.useRef<number | null>(null)

  // Supabase Auth & Cloud Sync
  const [user, setUser] = React.useState<User | null>(null)
  const [isAuthModalOpen, setIsAuthModalOpen] = React.useState(false)
  const [isSyncing, setIsSyncing] = React.useState(false)

  // PWA standalone detection & install prompt
  const [deferredPrompt, setDeferredPrompt] = React.useState<any>(null)
  const [isStandalone, setIsStandalone] = React.useState<boolean>(false)

  React.useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    setIsStandalone(!!standalone)

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e)
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstall)
    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstall)
  }, [])

  const handleInstallApp = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt()
      const choice = await deferredPrompt.userChoice
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null)
      }
    } else {
      showToast('Pilih "Tambahkan ke Layar Utama" (Add to Home Screen) di menu browser agar tampil tanpa bilah URL ✨')
    }
  }

  // Hitung daily streak secara dinamis berdasarkan catatan kalender
  const streakInfo = React.useMemo(() => calculateDailyStreak(notes), [notes])

  // Hitung statistik bekal ibadah 30 hari
  const prayerStats = React.useMemo(() => calculate30DayPrayerStats(prayers), [prayers])

  // Toggle dark mode class on document element
  React.useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark")
    } else {
      document.documentElement.classList.remove("dark")
    }
  }, [isDarkMode])

  // Scroll to top whenever active tab changes to prevent disoriented scrolling
  React.useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" })
  }, [activeTab])

  // Handler Sinkronisasi Data dengan Supabase Cloud (RLS Private)
  const handleSyncWithCloud = React.useCallback(async (targetUser: User) => {
    setIsSyncing(true)
    try {
      // 1. Sholat
      const cloudPrayers = await syncPrayersFromCloud(targetUser.id)
      if (cloudPrayers && Object.keys(cloudPrayers).length > 0) {
        setPrayers((prev) => {
          const merged = { ...prev, ...cloudPrayers }
          savePrayerRecords(merged)
          return merged
        })
      }

      // 2. Catatan Kalender
      const cloudNotes = await syncNotesFromCloud(targetUser.id)
      if (cloudNotes && Object.keys(cloudNotes).length > 0) {
        setNotes((prev) => {
          const merged = { ...prev, ...cloudNotes }
          saveNotesToStorage(merged)
          return merged
        })
      }

      // 3. Detail Jurnal (Pengeluaran, Foto, Mood)
      const cloudDetails = await syncDetailsFromCloud(targetUser.id)
      if (cloudDetails && Object.keys(cloudDetails).length > 0) {
        setDetails((prev) => {
          const merged = { ...prev, ...cloudDetails }
          saveDetailsToStorage(merged)
          return merged
        })
      }

      showToast("Data tersinkronisasi dengan Supabase Cloud ☁️")
    } catch (err) {
      console.error("Gagal sinkronisasi cloud:", err)
    } finally {
      setIsSyncing(false)
    }
  }, [])

  // Auto-check auth on mount & listen to login/logout
  React.useEffect(() => {
    getCurrentUser().then((u) => {
      if (u) {
        setUser(u)
        handleSyncWithCloud(u)
      }
    })

    const client = getSupabase()
    if (client) {
      const {
        data: { subscription },
      } = client.auth.onAuthStateChange((_event, session) => {
        const currentUser = session?.user || null
        setUser(currentUser)
        if (currentUser) {
          handleSyncWithCloud(currentUser)
        }
      })
      return () => subscription.unsubscribe()
    }
  }, [handleSyncWithCloud])

  const showToast = (msg: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    setToastMessage(msg)
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3200)
  }

  // Handle Tear Off sheet callback
  const handleTear = (month: Date) => {
    const monthName = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(month)
    showToast(`Lembaran ${monthName} telah purna. Selamat melangkah menyambut babak baru ✨`)

    try {
      confetti({
        particleCount: 70,
        spread: 90,
        origin: { y: 0.6 },
        colors: ["#ff3d4a", "#ffd83d", "#8ee5b0", "#9bcdff"],
      })
    } catch {
      // ignore
    }
  }

  // Handle Notes update from TearOffCalendar
  const handleNotesChange = (newNotes: CalendarNotes) => {
    setNotes(newNotes)
    saveNotesToStorage(newNotes)
  }

  // Handle Note Save callback from TearOffCalendar memo card with streak feedback
  const handleSaveCalendarNote = (
    _dateKey: string,
    note: CalendarNote | null,
    allNotes: CalendarNotes
  ) => {
    setNotes(allNotes)
    saveNotesToStorage(allNotes)
    if (user) {
      saveNoteToCloud(user.id, _dateKey, note)
    }

    if (note && note.text.trim()) {
      const nextStreak = calculateDailyStreak(allNotes)
      if (nextStreak.isActive && nextStreak.count > 0) {
        showToast(`Catatan tersimpan! 🔥 ${nextStreak.count} hari berturut-turut`)
      } else {
        showToast("Catatan tersimpan! 🔥 1 hari berturut-turut")
      }

      // Ledakan konfeti bertema api emas & merah
      try {
        confetti({
          particleCount: 50,
          spread: 75,
          origin: { y: 0.45 },
          colors: ["#ff3d4a", "#f59e0b", "#ff7a00", "#ffd83d", "#ef4444"],
        })
      } catch {
        // ignore
      }
    } else {
      showToast("Catatan dihapus.")
    }
  }

  // Handle Note update from DailyJournalCard
  const handleUpdateNoteFromCard = (dateKey: string, text: string, color: NoteColor) => {
    const nextNotes = {
      ...notes,
      [dateKey]: { text, color },
    }
    setNotes(nextNotes)
    saveNotesToStorage(nextNotes)

    if (text.trim()) {
      const nextStreak = calculateDailyStreak(nextNotes)
      if (nextStreak.isActive && nextStreak.count > 0) {
        showToast(`Catatan tersimpan! 🔥 ${nextStreak.count} hari berturut-turut`)
      } else {
        showToast("Catatan tersimpan! 🔥 1 hari berturut-turut")
      }
    }
  }

  // Handle Journal Details update
  const handleUpdateDetail = (detail: DailyJournalDetail) => {
    const nextDetails = {
      ...details,
      [detail.dateKey]: detail,
    }
    setDetails(nextDetails)
    saveDetailsToStorage(nextDetails)
    if (user) {
      saveDetailToCloud(user.id, detail)
    }
  }

  // Handle Expenses update for selected date
  const handleUpdateExpenses = (newExpenses: ExpenseItem[]) => {
    const existing = details[selectedDateKey] || {
      dateKey: selectedDateKey,
      title: "",
      content: "",
      mood: "happy",
      gratitude: ["", "", ""],
      habits: [],
      expenses: [],
    }
    const updatedDetail: DailyJournalDetail = {
      ...existing,
      dateKey: selectedDateKey,
      expenses: newExpenses,
      updatedAt: new Date().toISOString(),
    }
    handleUpdateDetail(updatedDetail)
  }

  // Handle Photo update for selected date
  const handleUpdatePhoto = (photoUrl: string, caption: string) => {
    const existing = details[selectedDateKey] || {
      dateKey: selectedDateKey,
      title: "",
      content: "",
      mood: "happy",
      gratitude: ["", "", ""],
      habits: [],
      expenses: [],
    }
    const updatedDetail: DailyJournalDetail = {
      ...existing,
      dateKey: selectedDateKey,
      photoUrl,
      photoCaption: caption,
      updatedAt: new Date().toISOString(),
    }
    handleUpdateDetail(updatedDetail)
  }

  // Handle Multi-Photo update for selected date
  const handleUpdatePhotos = (newPhotos: PhotoItem[]) => {
    const existing = details[selectedDateKey] || {
      dateKey: selectedDateKey,
      title: "",
      content: "",
      mood: "happy",
      gratitude: ["", "", ""],
      habits: [],
      expenses: [],
    }
    const coverPhoto = newPhotos[0]
    const updatedDetail: DailyJournalDetail = {
      ...existing,
      dateKey: selectedDateKey,
      photos: newPhotos,
      photoUrl: coverPhoto?.url || "",
      photoCaption: coverPhoto?.caption || "",
      updatedAt: new Date().toISOString(),
    }
    handleUpdateDetail(updatedDetail)
  }

  const handleAccentChange = (color: string) => {
    setAccent(color)
    saveAccentToStorage(color)
  }

  // Count active notes & entries
  const totalNotesCount = Object.keys(notes).length
  const totalJournalEntriesCount = Object.keys(details).filter((k) => details[k]?.content?.trim()).length

  // Calculate total expenses this month
  const now = new Date()
  const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
  const totalExpenseThisMonth = Object.entries(details)
    .filter(([key]) => key.startsWith(currentMonthPrefix))
    .reduce((acc, [, d]) => acc + (d.expenses?.reduce((sub, e) => sub + (e.amount || 0), 0) || 0), 0)

  // Total entries that have saved photos
  const totalPhotosCount = Object.values(details).filter(
    (d) => !!d.photoUrl && d.photoUrl.trim().length > 0
  ).length

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-background text-foreground transition-colors pb-24 sm:pb-12">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 z-50 -translate-x-1/2 transform rounded-full border border-border bg-foreground px-5 py-2.5 text-xs font-semibold text-background shadow-2xl backdrop-blur transition-all">
          {toastMessage}
        </div>
      )}

      {/* Navigation Header with Mobile Safe Area Support */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/85 backdrop-blur-md pt-[max(0.5rem,env(safe-area-inset-top,0px))]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-3.5 py-2.5 sm:px-6 sm:py-3">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <img
              src="/logo.svg"
              alt="Logo logharian"
              className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl sm:rounded-2xl shadow-sm transition-transform hover:scale-105 shrink-0 object-contain"
            />
            <div>
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight">logharian</h1>
            </div>
          </div>

          {/* Controls: Stats, Themes & Dark Mode */}
          <div className="flex items-center gap-1.5 sm:gap-3">
            {/* Desktop Streak & Stats */}
            <div className="hidden items-center gap-2 rounded-full border border-border bg-muted/60 px-3 py-1 text-xs font-medium md:flex">
              {streakInfo.isActive ? (
                <span
                  className="flex items-center gap-1.5 text-amber-500 font-bold transition-all"
                  title={`${streakInfo.count} hari berturut-turut aktif mengisi catatan`}
                >
                  <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500 animate-pulse" />
                  <span>{streakInfo.count} Hari Streak</span>
                </span>
              ) : (
                <span
                  className="flex items-center gap-1.5 text-muted-foreground/60 font-semibold transition-all cursor-help"
                  title="Streak redup (0 hari). Tulis catatan hari ini untuk menyalakan kembali api streak!"
                >
                  <Flame className="h-3.5 w-3.5 grayscale opacity-30 text-stone-400" />
                  <span>0 Hari Streak</span>
                </span>
              )}
              <span className="text-border">|</span>
              <div
                className="flex items-center gap-1 font-semibold transition-colors duration-300"
                style={{ color: accent }}
                title={`Bekal Ibadah (30 Hari): ${prayerStats.totalCompleted}/150 sholat (${prayerStats.formattedPercentage})`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Bekal: {prayerStats.formattedPercentage}</span>
              </div>
              <span className="text-border">|</span>
              <button
                type="button"
                onClick={() => setActiveTab("finance")}
                className="flex items-center gap-1 text-foreground font-semibold hover:text-primary transition-colors cursor-pointer"
                title="Buka Catatan Pengeluaran Bulan Ini"
              >
                <Wallet className="h-3.5 w-3.5 text-emerald-500" />
                {formatRupiah(totalExpenseThisMonth)}
              </button>
              <span className="text-border">|</span>
              <span className="text-muted-foreground">
                {totalNotesCount} Notes
              </span>
            </div>

            {/* Mobile Compact Stats Pill */}
            <div className="flex md:hidden items-center gap-1 rounded-full border border-border bg-muted/70 px-2 py-1 text-[10.5px] font-bold">
              {streakInfo.isActive ? (
                <span
                  className="flex items-center gap-1 text-amber-500 font-bold transition-all"
                  title={`${streakInfo.count} hari berturut-turut aktif`}
                >
                  <Flame className="h-3 w-3 fill-amber-500 text-amber-500 animate-pulse" />
                  <span>{streakInfo.count}</span>
                </span>
              ) : (
                <span
                  className="flex items-center gap-1 text-muted-foreground/60 font-semibold transition-all cursor-help"
                  title="Streak redup (0 hari). Tulis catatan hari ini untuk menyalakan!"
                >
                  <Flame className="h-3 w-3 grayscale opacity-30 text-stone-400" />
                  <span>0</span>
                </span>
              )}
              <span className="text-border/80">|</span>
              <span
                className="flex items-center gap-0.5 font-bold transition-colors duration-300"
                style={{ color: accent }}
                title={`Bekal Ibadah: ${prayerStats.formattedPercentage}`}
              >
                <Sparkles className="h-3 w-3" />
                <span>{prayerStats.formattedPercentage}</span>
              </span>
              <span className="text-border/80">|</span>
              <button
                type="button"
                onClick={() => setActiveTab("finance")}
                className="flex items-center gap-1 text-foreground font-semibold"
              >
                <Wallet className="h-3 w-3 text-emerald-500 shrink-0" />
                <span className="max-w-[70px] truncate">{formatRupiah(totalExpenseThisMonth)}</span>
              </button>
            </div>

            {/* Accent Theme Picker */}
            <div className="flex items-center gap-1 rounded-full border border-border bg-card p-1 shadow-sm">
              {ACCENT_PRESETS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  title={p.name}
                  onClick={() => handleAccentChange(p.value)}
                  className={`h-4 w-4 sm:h-5 sm:w-5 rounded-full transition-transform ${p.bg} ${
                    accent === p.value ? "scale-115 ring-2 ring-foreground/20 ring-offset-1" : "opacity-60 hover:opacity-100"
                  }`}
                />
              ))}
            </div>

            {/* Dark Mode Button */}
            <button
              type="button"
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-sm transition-colors hover:bg-muted active:scale-95"
              title={isDarkMode ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
            >
              {isDarkMode ? <Sun className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-400" /> : <Moon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
            </button>

            {/* Install App Button (When not yet running in Standalone Web App mode) */}
            {!isStandalone && (
              <button
                type="button"
                onClick={handleInstallApp}
                className="flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary hover:bg-primary/20 transition-all active:scale-95 cursor-pointer shadow-xs"
                title="Pasang aplikasi logharian ke Layar Utama agar tampil fullscreen tanpa bilah URL"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden min-[480px]:inline">Pasang App</span>
              </button>
            )}

            {/* User Account & Cloud Sync Button */}
            <button
              type="button"
              onClick={() => setIsAuthModalOpen(true)}
              className="flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold transition-all cursor-pointer active:scale-95 shadow-xs shrink-0"
              style={
                user
                  ? { borderColor: `${accent}40`, backgroundColor: `${accent}14` }
                  : { borderColor: `${accent}50`, backgroundColor: `${accent}18`, color: accent }
              }
              title={user ? `Akun: ${user.email} (Tersinkron Cloud)` : "Masuk / Sinkronisasi Cloud"}
            >
              {user ? (
                <>
                  <div
                    className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white shrink-0"
                    style={{ backgroundColor: accent }}
                  >
                    {(user.user_metadata?.full_name || user.email || "U")[0].toUpperCase()}
                  </div>
                  <span className="hidden sm:inline max-w-[85px] truncate text-foreground text-[11px]">
                    {user.user_metadata?.full_name || user.email?.split("@")[0]}
                  </span>
                  <Cloud className="h-3 w-3 text-emerald-500 shrink-0" />
                </>
              ) : (
                <>
                  <UserIcon className="h-3.5 w-3.5 shrink-0" />
                  <span className="text-[11px] font-bold">Masuk</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Motivational Quote Banner (Desktop & Tablet) */}
        {activeTab === "calendar" ? (
          <div className="hidden sm:block border-t border-border/60 bg-muted/40 px-3 py-1.5 sm:px-4 sm:py-2 text-center text-[11px] sm:text-xs backdrop-blur-sm animate-in fade-in duration-200">
            <span className="font-bold text-primary">💡 Pengingat:</span>{" "}
            <span className="italic font-medium text-foreground/90">
              &ldquo;Jangan hanya menjadi penonton di harimu sendiri. Lakukan sesuatu, sekecil apa pun itu.&rdquo;
            </span>
          </div>
        ) : activeTab === "history" ? (
          <div className="hidden sm:block border-t border-border/60 bg-muted/40 px-3 py-1.5 sm:px-4 sm:py-2 text-center text-[11px] sm:text-xs backdrop-blur-sm animate-in fade-in duration-200">
            <span className="font-bold text-primary">🎞️ Pengingat:</span>{" "}
            <span className="italic font-medium text-foreground/90">
              &ldquo;Hari yang kau anggap biasa saja hari ini adalah momen yang akan kamu rindukan suatu saat nanti, maka abadikanlah.&rdquo;
            </span>
          </div>
        ) : null}
      </header>

      {/* Main Body */}
      <main className="mx-auto max-w-7xl px-3 py-3 sm:px-6 sm:py-8 pb-24 sm:pb-12 w-full min-w-0 overflow-x-hidden">
        {/* Desktop Navigation Tabs */}
        <div className="hidden sm:flex mb-8 flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("calendar")}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition-all ${
              activeTab === "calendar"
                ? "bg-foreground text-background shadow-md"
                : "border border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            Kalender & Jurnal Hari Ini
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("finance")}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition-all ${
              activeTab === "finance"
                ? "bg-foreground text-background shadow-md"
                : "border border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            <Wallet className="h-3.5 w-3.5" />
            Buku Kas & Pengeluaran
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold transition-all ${
              activeTab === "history"
                ? "bg-foreground text-background shadow-md"
                : "border border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            <Camera className="h-3.5 w-3.5" />
            Album Foto ({totalPhotosCount})
          </button>
        </div>

        {activeTab === "calendar" ? (
          <div className="space-y-4 sm:space-y-8">
            {/* Interactive Tear-Off Calendar Section */}
            <section className="space-y-2 sm:space-y-4">
              <div className="mx-auto max-w-2xl text-center hidden sm:block">
                <h2 className="font-serif text-2xl sm:text-3xl md:text-4xl font-normal tracking-tight text-foreground leading-snug">
                  <span>Lepaskan yang Berlalu, </span>
                  <span
                    className="italic font-medium transition-colors"
                    style={{ color: accent }}
                  >
                    Abadikan yang Bermakna
                  </span>
                </h2>
              </div>

              {/* The Core TearOffCalendar Component */}
              <div className="py-2">
                <TearOffCalendar
                  accent={accent}
                  notes={notes}
                  prayers={prayers}
                  streak={streakInfo}
                  onNotesChange={handleNotesChange}
                  onSaveNote={handleSaveCalendarNote}
                  onTear={handleTear}
                  onSelectDay={(key) => setSelectedDateKey(key)}
                />
              </div>
            </section>

            {/* Absen Sholat 5 Waktu & Bekal Ibadah (30 Hari) */}
            <section className="mx-auto max-w-4xl">
              <DailyPrayerSection
                dateKey={selectedDateKey}
                prayers={prayers}
                onUpdatePrayers={(newPrayers) => {
                  setPrayers(newPrayers)
                  savePrayerRecords(newPrayers)
                  if (user && newPrayers[selectedDateKey]) {
                    savePrayerToCloud(user.id, newPrayers[selectedDateKey])
                  }
                }}
                accentColor={accent}
                onSelectDate={(key) => setSelectedDateKey(key)}
              />
            </section>

            {/* Pengeluaran Hari Ini (Tepat di bawah kalender) */}
            <section className="mx-auto max-w-4xl">
              <DailyExpensesSection
                expenses={details[selectedDateKey]?.expenses || []}
                onUpdateExpenses={handleUpdateExpenses}
                accentColor={accent}
                dateKey={selectedDateKey}
              />
            </section>

            {/* Foto Kenangan Hari Ini (Mendukung Multi-Foto Galeri) */}
            <section className="mx-auto max-w-4xl pt-1">
              <PhotoMemorySection
                dateKey={selectedDateKey}
                photos={details[selectedDateKey]?.photos}
                photoUrl={details[selectedDateKey]?.photoUrl}
                photoCaption={details[selectedDateKey]?.photoCaption}
                accentColor={accent}
                onUpdatePhotos={handleUpdatePhotos}
                onUpdatePhoto={handleUpdatePhoto}
              />
            </section>
          </div>
        ) : activeTab === "finance" ? (
          <FinanceOverview
            details={details}
            accentColor={accent}
            onSelectDate={(d) => {
              setSelectedDateKey(d)
              setActiveTab("calendar")
            }}
          />
        ) : (
          /* Photo Memories Album Section */
          <ArchiveMemoriesSection
            details={details}
            accentColor={accent}
            onSelectDate={(d) => {
              setSelectedDateKey(d)
              setActiveTab("calendar")
              window.scrollTo({ top: 0, behavior: "smooth" })
            }}
          />
        )}
      </main>

      {/* Floating Bottom Navigation Bar for Mobile with Safe Area Inset */}
      <nav
        aria-label="Navigasi Mobile"
        className="fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-sm z-50 sm:hidden"
      >
        <div className="flex items-center justify-between rounded-full border border-border/80 bg-background/95 p-1.5 shadow-[0_10px_25px_-5px_rgba(0,0,0,0.22)] backdrop-blur-xl">
          <button
            type="button"
            onClick={() => {
              setActiveTab("calendar")
              window.scrollTo({ top: 0, behavior: "smooth" })
            }}
            className={`flex flex-1 flex-col items-center justify-center py-2 px-1 rounded-full text-[11px] font-bold transition-all ${
              activeTab === "calendar"
                ? "bg-foreground text-background shadow-xs"
                : "text-muted-foreground hover:text-foreground active:scale-95"
            }`}
          >
            <CalendarDays className="h-4 w-4 mb-0.5" />
            <span>Jurnal</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("finance")
              window.scrollTo({ top: 0, behavior: "smooth" })
            }}
            className={`flex flex-1 flex-col items-center justify-center py-2 px-1 rounded-full text-[11px] font-bold transition-all ${
              activeTab === "finance"
                ? "bg-foreground text-background shadow-xs"
                : "text-muted-foreground hover:text-foreground active:scale-95"
            }`}
          >
            <Wallet className="h-4 w-4 mb-0.5" />
            <span>Buku Kas</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("history")
              window.scrollTo({ top: 0, behavior: "smooth" })
            }}
            className={`flex flex-1 flex-col items-center justify-center py-2 px-1 rounded-full text-[11px] font-bold transition-all ${
              activeTab === "history"
                ? "bg-foreground text-background shadow-xs"
                : "text-muted-foreground hover:text-foreground active:scale-95"
            }`}
          >
            <Camera className="h-4 w-4 mb-0.5" />
            <span>Album Foto</span>
          </button>
          <button
            type="button"
            onClick={() => setIsAuthModalOpen(true)}
            className="flex flex-1 flex-col items-center justify-center py-2 px-1 rounded-full text-[11px] font-bold text-muted-foreground hover:text-foreground active:scale-95 transition-all"
          >
            {user ? (
              <div className="relative mb-0.5">
                <div
                  className="flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-white shrink-0"
                  style={{ backgroundColor: accent }}
                >
                  {(user.user_metadata?.full_name || user.email || "U")[0].toUpperCase()}
                </div>
                <span className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 rounded-full bg-emerald-500 ring-1 ring-background" />
              </div>
            ) : (
              <UserIcon className="h-4 w-4 mb-0.5 text-foreground" />
            )}
            <span className={user ? "" : "text-foreground font-bold"}>
              {user ? "Akun" : "Masuk"}
            </span>
          </button>
        </div>
      </nav>

      {/* Auth & Cloud Sync Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        user={user}
        onUserChange={(newUser) => {
          setUser(newUser)
          if (newUser) {
            handleSyncWithCloud(newUser)
          }
        }}
        onManualSync={() => {
          if (user) handleSyncWithCloud(user)
        }}
        accentColor={accent}
      />
    </div>
  )
}
