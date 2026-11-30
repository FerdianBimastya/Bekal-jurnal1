import * as React from "react"
import {
  BookOpen,
  Calendar,
  Camera,
  CheckCircle2,
  Circle,
  Copy,
  Heart,
  PencilLine,
  Plus,
  Save,
  Sparkles,
  Tag,
  Trash2,
  Check,
} from "lucide-react"
import confetti from "canvas-confetti"
import type { CalendarNotes, NoteColor } from "@/components/ui/tear-off-calendar"
import { NOTE_COLORS, COLOR_NAMES, COLOR_LABELS, getColorForDate } from "@/components/ui/tear-off-calendar"
import type { DailyJournalDetail, ExpenseItem, MoodType } from "@/types/journal"
import {
  formatHumanDate,
  formatRupiah,
  MOODS,
  PRESET_PHOTOS,
} from "@/lib/journal-storage"

interface DailyJournalCardProps {
  dateKey: string
  notes: CalendarNotes
  details: Record<string, DailyJournalDetail>
  accentColor: string
  onUpdateNote: (dateKey: string, text: string, color: NoteColor) => void
  onUpdateDetail: (detail: DailyJournalDetail) => void
}

export const DailyJournalCard: React.FC<DailyJournalCardProps> = ({
  dateKey,
  notes,
  details,
  accentColor,
  onUpdateNote,
  onUpdateDetail,
}) => {
  const currentNote = notes[dateKey]
  const currentDetail: DailyJournalDetail = details[dateKey] || {
    dateKey,
    title: "",
    content: "",
    mood: "happy",
    gratitude: ["", "", ""],
    habits: [
      { id: "1", title: "Minum 2 Liter Air", completed: false, icon: "Droplets" },
      { id: "2", title: "Membaca 15 Menit", completed: false, icon: "BookOpen" },
      { id: "3", title: "Olahraga / Bergerak", completed: false, icon: "Activity" },
      { id: "4", title: "Refleksi & Bersyukur", completed: false, icon: "Sparkles" },
    ],
    photoUrl: PRESET_PHOTOS[0].url,
    photoCaption: PRESET_PHOTOS[0].caption,
    tags: ["JurnalHarian"],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }

  const [title, setTitle] = React.useState(currentDetail.title || "")
  const [content, setContent] = React.useState(currentDetail.content || "")
  const [mood, setMood] = React.useState<MoodType>(currentDetail.mood || "happy")
  const [gratitude, setGratitude] = React.useState<string[]>(
    currentDetail.gratitude && currentDetail.gratitude.length === 3
      ? currentDetail.gratitude
      : ["", "", ""]
  )
  const [habits, setHabits] = React.useState(currentDetail.habits || [])
  const [expenses, setExpenses] = React.useState<ExpenseItem[]>(currentDetail.expenses || [])
  const [selectedPhoto, setSelectedPhoto] = React.useState(
    currentDetail.photoUrl || PRESET_PHOTOS[0].url
  )
  const [photoCaption, setPhotoCaption] = React.useState(
    currentDetail.photoCaption || PRESET_PHOTOS[0].caption
  )
  const [noteText, setNoteText] = React.useState(currentNote?.text || "")
  const [noteColor, setNoteColor] = React.useState<NoteColor>(currentNote?.color || getColorForDate(dateKey))
  const [isCopied, setIsCopied] = React.useState(false)
  const [savedSuccess, setSavedSuccess] = React.useState(false)

  // Sync state when dateKey changes
  React.useEffect(() => {
    const detail = details[dateKey]
    const note = notes[dateKey]
    setTitle(detail?.title || "")
    setContent(detail?.content || "")
    setMood(detail?.mood || "happy")
    setGratitude(detail?.gratitude?.length === 3 ? detail.gratitude : ["", "", ""])
    setHabits(
      detail?.habits || [
        { id: "1", title: "Minum 2 Liter Air", completed: false, icon: "Droplets" },
        { id: "2", title: "Membaca 15 Menit", completed: false, icon: "BookOpen" },
        { id: "3", title: "Olahraga / Bergerak", completed: false, icon: "Activity" },
        { id: "4", title: "Refleksi & Bersyukur", completed: false, icon: "Sparkles" },
      ]
    )
    setExpenses(detail?.expenses || [])
    setSelectedPhoto(detail?.photoUrl || PRESET_PHOTOS[Math.floor(Math.random() * PRESET_PHOTOS.length)].url)
    setPhotoCaption(detail?.photoCaption || PRESET_PHOTOS[0].caption)
    setNoteText(note?.text || "")
    setNoteColor(note?.color || getColorForDate(dateKey))
  }, [dateKey, details, notes])

  const handleToggleHabit = (id: string) => {
    const updated = habits.map((h) => (h.id === id ? { ...h, completed: !h.completed } : h))
    setHabits(updated)
    // auto save habits
    onUpdateDetail({
      ...currentDetail,
      habits: updated,
      updatedAt: new Date().toISOString(),
    })
  }

  const handleUpdateExpenses = (newExpenses: ExpenseItem[]) => {
    setExpenses(newExpenses)
    onUpdateDetail({
      ...currentDetail,
      expenses: newExpenses,
      updatedAt: new Date().toISOString(),
    })
  }

  const handleGratitudeChange = (index: number, val: string) => {
    const updated = [...gratitude]
    updated[index] = val
    setGratitude(updated)
  }

  const handleSave = () => {
    const updatedDetail: DailyJournalDetail = {
      ...currentDetail,
      dateKey,
      title: title.trim(),
      content: content.trim(),
      mood,
      gratitude,
      habits,
      expenses,
      photoUrl: selectedPhoto,
      photoCaption: photoCaption.trim(),
      updatedAt: new Date().toISOString(),
    }

    onUpdateDetail(updatedDetail)

    if (noteText.trim()) {
      onUpdateNote(dateKey, noteText.trim(), noteColor)
    }

    setSavedSuccess(true)
    setTimeout(() => setSavedSuccess(false), 2400)

    // Trigger soft confetti celebration
    try {
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.8 },
      })
    } catch {
      // ignore
    }
  }

  const totalExpenseToday = expenses.reduce((acc, curr) => acc + (curr.amount || 0), 0)

  const handleCopyJournal = () => {
    const text = `📖 Jurnal Keseharian (${formatHumanDate(dateKey)})\n` +
      `Mood: ${MOODS.find((m) => m.type === mood)?.label}\n\n` +
      (title ? `Judul: ${title}\n` : "") +
      (content ? `Refleksi:\n${content}\n\n` : "") +
      `Tiga Hal yang Disyukuri:\n1. ${gratitude[0] || '-'}\n2. ${gratitude[1] || '-'}\n3. ${gratitude[2] || '-'}\n\n` +
      `Habit Selesai: ${habits.filter((h) => h.completed).length}/${habits.length}\n` +
      `Total Pengeluaran: ${formatRupiah(totalExpenseToday)} (${expenses.length} transaksi)\n` +
      (noteText ? `Sticky Note: "${noteText}"\n` : "")

    navigator.clipboard.writeText(text)
    setIsCopied(true)
    setTimeout(() => setIsCopied(false), 2000)
  }

  const completedHabitsCount = habits.filter((h) => h.completed).length

  return (
    <div className="mx-auto w-full max-w-[880px] rounded-[22px] sm:rounded-[30px] border border-border bg-card p-4 sm:p-6 shadow-xl transition-all">
      {/* Top Header */}
      <div className="border-b border-border pb-4 sm:pb-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl sm:rounded-2xl text-white shadow-md shrink-0"
              style={{ backgroundColor: accentColor }}
            >
              <Calendar className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-foreground sm:text-2xl">
                {formatHumanDate(dateKey)}
              </h2>
              <p className="text-[11px] sm:text-xs font-medium text-muted-foreground">
                Catatan harian, refleksi rasa syukur, dan kebiasaan baik
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 justify-end">
            <button
              type="button"
              onClick={handleCopyJournal}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/80 px-3.5 py-1.5 text-xs font-semibold text-secondary-foreground transition-colors hover:bg-secondary active:scale-95"
              title="Salin Jurnal ke Clipboard"
            >
              {isCopied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {isCopied ? "Tersalin!" : "Bagikan"}
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition-transform active:scale-95"
              style={{ backgroundColor: accentColor }}
            >
              {savedSuccess ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
              {savedSuccess ? "Tersimpan ✨" : "Simpan Jurnal"}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* Left Column: Mood, Title, Journal Story & Gratitude */}
        <div className="space-y-6">
          {/* Mood Section */}
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Bagaimana perasaanmu hari ini?
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {MOODS.map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => setMood(item.type)}
                  className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs font-medium transition-all ${
                    mood === item.type
                      ? `${item.color} ring-2 ring-offset-1`
                      : "border-border bg-background hover:bg-muted/50 text-foreground"
                  }`}
                >
                  <span className="text-base">{item.emoji}</span>
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Journal Title & Story */}
          <div className="space-y-3">
            <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <PencilLine className="h-3.5 w-3.5" />
              Cerita & Refleksi Hari Ini
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Judul hari ini... (misal: Hari yang penuh kejutan menyenangkan)"
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-base sm:text-sm font-semibold placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
            <textarea
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Tuliskan pengalaman, apa yang dipelajari, perasaan, atau hal berkesan hari ini..."
              className="w-full resize-none rounded-xl border border-border bg-background p-4 text-base sm:text-sm leading-relaxed placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>

          {/* Three Gratitudes */}
          <div className="space-y-2.5 rounded-2xl border border-border/80 bg-muted/40 p-3.5 sm:p-4">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <Heart className="h-3.5 w-3.5 text-rose-500" />
              3 Hal yang Disyukuri Hari Ini
            </div>
            <p className="text-[11px] text-muted-foreground">
              Rasa syukur melatih pikiran untuk melihat kebaikan dalam setiap keadaan.
            </p>
            <div className="space-y-2 pt-1">
              {gratitude.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-background text-[11px] font-bold text-muted-foreground shadow-sm">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={item}
                    onChange={(e) => handleGratitudeChange(idx, e.target.value)}
                    placeholder={`Hal ${idx + 1} yang disyukuri...`}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm sm:text-xs placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Sticky Note Sync, Habits Tracker, & Photo Memory */}
        <div className="space-y-6">
          {/* Quick Sticky Note (Integrated with TearOffCalendar) */}
          <div
            className="relative rounded-2xl p-4 shadow-md overflow-hidden border border-amber-300/60"
            style={{
              background: `linear-gradient(175deg, ${NOTE_COLORS[noteColor][0]}, ${NOTE_COLORS[noteColor][1]})`,
              color: "#1e293b",
            }}
          >
            {/* Authentic notebook lined paper pattern */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundImage: `
                  linear-gradient(90deg, transparent 38px, rgba(239, 68, 68, 0.45) 38px, rgba(239, 68, 68, 0.45) 39.5px, transparent 39.5px),
                  repeating-linear-gradient(to bottom, transparent 0px, transparent 31px, rgba(59, 130, 246, 0.25) 31px, rgba(59, 130, 246, 0.25) 32px)
                `,
                backgroundPosition: "0 0, 0 46px",
              }}
            />

            <div className="relative mb-2 flex items-center justify-between z-10 border-b border-red-300/40 pb-1.5 pl-10">
              <span className="text-base font-bold text-amber-950 flex items-center gap-1.5" style={{ fontFamily: '"Kalam", "Caveat", cursive' }}>
                📝 Kertas Catatan Bergaris
              </span>
              <div className="flex items-center gap-1.5" role="group" aria-label="Pilih Warna Kertas">
                {COLOR_NAMES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNoteColor(c)}
                    className={`h-4.5 w-4.5 rounded-full border border-black/25 transition-all hover:scale-115 ${noteColor === c ? "ring-2 ring-stone-900 scale-110 shadow-xs" : ""}`}
                    style={{ background: NOTE_COLORS[c][0] }}
                    title={COLOR_LABELS[c]}
                  />
                ))}
              </div>
            </div>
            <textarea
              rows={4}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              maxLength={140}
              placeholder="Tulis catatan, rencana, atau jejak harimu di kertas bergaris..."
              style={{
                lineHeight: "32px",
                fontFamily: '"Kalam", "Caveat", "Indie Flower", cursive',
                fontSize: "19px",
                fontWeight: 500,
                paddingLeft: "42px",
                paddingTop: "4px",
              }}
              className="relative w-full resize-none border-none bg-transparent font-medium text-slate-900 placeholder:text-slate-600/40 focus:outline-none z-10"
            />
            <div className="relative mt-1 flex justify-between text-[11px] font-semibold text-amber-950/70 z-10 pl-10">
              <span>Tersinkronisasi dengan kalender sobek di atas</span>
              <span>{noteText.length}/140</span>
            </div>
          </div>

          {/* Daily Habits Checklist */}
          <div className="rounded-2xl border border-border bg-muted/30 p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Habit Tracker
                </span>
              </div>
              <span className="rounded-full bg-background px-2.5 py-0.5 text-[11px] font-bold text-foreground">
                {completedHabitsCount}/{habits.length} Selesai
              </span>
            </div>

            <div className="space-y-2">
              {habits.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => handleToggleHabit(h.id)}
                  className={`flex w-full items-center justify-between rounded-xl border p-2.5 text-left text-xs transition-all ${
                    h.completed
                      ? "border-emerald-200 bg-emerald-50/80 text-emerald-900 dark:border-emerald-800/50 dark:bg-emerald-950/30 dark:text-emerald-300"
                      : "border-border bg-background hover:bg-muted text-foreground"
                  }`}
                >
                  <span className={h.completed ? "line-through opacity-85" : "font-medium"}>
                    {h.title}
                  </span>
                  {h.completed ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Circle className="h-4 w-4 text-muted-foreground/60" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Photo Memory of the Day (Curated Unsplash Stock Images) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Camera className="h-3.5 w-3.5" />
                Foto Kenangan Hari Ini
              </span>
              <span className="text-[10px] lowercase text-muted-foreground/80">Unsplash HD</span>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-border bg-muted/40 group">
              <img
                src={selectedPhoto}
                alt="Kenangan hari ini"
                className="h-36 w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent p-2.5 text-white">
                <p className="truncate text-xs font-medium">{photoCaption}</p>
              </div>
            </div>

            {/* Quick Unsplash selector */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              {PRESET_PHOTOS.map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSelectedPhoto(p.url)
                    setPhotoCaption(p.caption)
                  }}
                  className={`h-9 w-12 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                    selectedPhoto === p.url ? "border-primary scale-105" : "border-transparent opacity-60 hover:opacity-100"
                  }`}
                >
                  <img src={p.url} alt={`Preset ${idx + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
