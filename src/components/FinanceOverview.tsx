import * as React from "react"
import {
  ArrowUpRight,
  Calendar,
  CreditCard,
  PieChart,
  Plus,
  Receipt,
  Search,
  TrendingDown,
  Wallet,
  X,
} from "lucide-react"
import type { DailyJournalDetail, ExpenseCategory, ExpenseItem } from "@/types/journal"
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  formatHumanDate,
  formatRupiah,
} from "@/lib/journal-storage"

interface FinanceOverviewProps {
  details: Record<string, DailyJournalDetail>
  accentColor: string
  onSelectDate: (dateKey: string) => void
}

export const FinanceOverview: React.FC<FinanceOverviewProps> = ({
  details,
  accentColor,
  onSelectDate,
}) => {
  const [selectedCategory, setSelectedCategory] = React.useState<string>("all")
  const [searchQuery, setSearchQuery] = React.useState<string>("")
  const [mobileTab, setMobileTab] = React.useState<"transactions" | "categories">("transactions")
  const [showReminder, setShowReminder] = React.useState<boolean>(true)

  // Aggregate all expenses across all dates
  const allExpenses: { dateKey: string; item: ExpenseItem }[] = React.useMemo(() => {
    const list: { dateKey: string; item: ExpenseItem }[] = []
    Object.entries(details).forEach(([dateKey, detail]) => {
      if (detail.expenses && Array.isArray(detail.expenses)) {
        detail.expenses.forEach((item) => {
          list.push({ dateKey, item })
        })
      }
    })
    return list.sort((a, b) => b.dateKey.localeCompare(a.dateKey))
  }, [details])

  const totalExpenseAllTime = allExpenses.reduce((acc, curr) => acc + (curr.item.amount || 0), 0)

  // Calculate current month's expenses
  const now = new Date()
  const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
  const thisMonthExpenses = allExpenses.filter((e) => e.dateKey.startsWith(currentMonthPrefix))
  const totalExpenseThisMonth = thisMonthExpenses.reduce((acc, curr) => acc + (curr.item.amount || 0), 0)

  // Unique active days with expenses this month
  const activeExpenseDays = new Set(thisMonthExpenses.map((e) => e.dateKey)).size
  const avgExpensePerDay = activeExpenseDays > 0 ? Math.round(totalExpenseThisMonth / activeExpenseDays) : 0

  // Category breakdown calculation
  const categoryTotals: Record<ExpenseCategory, number> = React.useMemo(() => {
    const map = {
      food: 0,
      transport: 0,
      shopping: 0,
      bills: 0,
      entertainment: 0,
      health: 0,
      other: 0,
    } as Record<ExpenseCategory, number>

    allExpenses.forEach(({ item }) => {
      if (map[item.category] !== undefined) {
        map[item.category] += item.amount
      } else {
        map.other += item.amount
      }
    })
    return map
  }, [allExpenses])

  // Find biggest category
  const sortedCategories = Object.entries(categoryTotals)
    .map(([cat, total]) => ({
      category: cat as ExpenseCategory,
      total,
      percentage: totalExpenseAllTime > 0 ? Math.round((total / totalExpenseAllTime) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total)

  const biggestCategory = sortedCategories[0]

  // Filtered transactions
  const filteredExpenses = allExpenses.filter(({ dateKey, item }) => {
    const matchesCat = selectedCategory === "all" || item.category === selectedCategory
    const matchesSearch =
      !searchQuery.trim() ||
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      dateKey.includes(searchQuery)
    return matchesCat && matchesSearch
  })

  const todayKeyStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`

  return (
    <div className="mx-auto max-w-5xl w-full min-w-0 space-y-3.5 sm:space-y-6 animate-in fade-in duration-300">
      {/* Pengingat Bijak Keuangan & Sedekah */}
      {showReminder && (
        <div className="rounded-2xl border border-amber-300/80 bg-amber-50/90 dark:border-amber-800/60 dark:bg-amber-950/35 p-3.5 sm:p-4 text-xs shadow-2xs flex items-start justify-between gap-3 animate-in fade-in duration-200">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="text-lg shrink-0 mt-0.5">🕊️</span>
            <div className="space-y-1">
              <p className="font-bold text-xs sm:text-sm text-amber-950 dark:text-amber-200 leading-snug">
                &ldquo;Uang yang keluar untuk sedekah tidak pernah benar-benar hilang.&rdquo;
              </p>
              <p className="text-[11px] sm:text-xs text-amber-900/80 dark:text-amber-300/80 leading-relaxed">
                Boleh ketat mengatur arus kas, asal hati tetap lapang untuk memberi — sedikit dari kita sangat berarti bagi mereka.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowReminder(false)}
            className="text-amber-800/60 hover:text-amber-900 dark:text-amber-400/60 dark:hover:text-amber-300 p-1 rounded-lg shrink-0 transition-colors -mr-1 -mt-1"
            title="Tutup pengingat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Mobile Unified Summary Card (Compact & Space-saving) */}
      <div className="sm:hidden rounded-2xl border border-border bg-card p-3.5 shadow-sm space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Total Pengeluaran Bulan Ini
            </span>
            <p className="text-xl font-black tracking-tight text-foreground">
              {formatRupiah(totalExpenseThisMonth)}
            </p>
          </div>
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-xs"
            style={{ backgroundColor: accentColor }}
          >
            <Wallet className="h-4 w-4" />
          </div>
        </div>

        {/* 3 mini columns */}
        <div className="grid grid-cols-3 gap-1.5 border-t border-border/60 pt-2 text-center">
          <div className="rounded-xl bg-muted/40 py-1.5 px-1">
            <span className="block text-[9px] font-semibold text-muted-foreground uppercase">Rata-rata/Hari</span>
            <span className="block text-[11px] font-bold text-foreground truncate mt-0.5">
              {formatRupiah(avgExpensePerDay)}
            </span>
          </div>
          <div className="rounded-xl bg-muted/40 py-1.5 px-1">
            <span className="block text-[9px] font-semibold text-muted-foreground uppercase">Pos Terbesar</span>
            <span className="block text-[11px] font-bold text-foreground truncate mt-0.5">
              {biggestCategory && biggestCategory.total > 0
                ? EXPENSE_CATEGORIES.find((c) => c.id === biggestCategory.category)?.label?.split(" ")[0] || "Ada"
                : "-"}
            </span>
          </div>
          <div className="rounded-xl bg-muted/40 py-1.5 px-1">
            <span className="block text-[9px] font-semibold text-muted-foreground uppercase">Akumulasi</span>
            <span className="block text-[11px] font-bold text-foreground truncate mt-0.5">
              {formatRupiah(totalExpenseAllTime)}
            </span>
          </div>
        </div>
      </div>

      {/* KPI Stats Cards (Tablet & Desktop Grid) */}
      <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {/* Card 1: Pengeluaran Bulan Ini */}
        <div className="rounded-2xl border border-border bg-card p-3 sm:p-4 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider">
              Bulan Ini
            </span>
            <div
              className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-lg text-white"
              style={{ backgroundColor: accentColor }}
            >
              <Wallet className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            </div>
          </div>
          <p className="mt-2 text-base sm:text-xl font-black tracking-tight text-foreground truncate">
            {formatRupiah(totalExpenseThisMonth)}
          </p>
          <p className="mt-0.5 text-[10px] sm:text-[11px] text-muted-foreground truncate">
            {thisMonthExpenses.length} transaksi
          </p>
        </div>

        {/* Card 2: Rata-Rata / Hari */}
        <div className="rounded-2xl border border-border bg-card p-3 sm:p-4 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider">
              Rata-rata/Hari
            </span>
            <div className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              <TrendingDown className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            </div>
          </div>
          <p className="mt-2 text-base sm:text-xl font-black tracking-tight text-foreground truncate">
            {formatRupiah(avgExpensePerDay)}
          </p>
          <p className="mt-0.5 text-[10px] sm:text-[11px] text-muted-foreground truncate">
            Hari aktif belanja
          </p>
        </div>

        {/* Card 3: Pos Terbesar */}
        <div className="rounded-2xl border border-border bg-card p-3 sm:p-4 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider">
              Pos Terbesar
            </span>
            <div className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
              <PieChart className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            </div>
          </div>
          <p className="mt-2 text-sm sm:text-lg font-black tracking-tight text-foreground truncate">
            {biggestCategory && biggestCategory.total > 0
              ? EXPENSE_CATEGORIES.find((c) => c.id === biggestCategory.category)?.label
              : "Belum Ada"}
          </p>
          <p className="mt-0.5 text-[10px] sm:text-[11px] text-muted-foreground truncate">
            {biggestCategory && biggestCategory.total > 0
              ? `${biggestCategory.percentage}% (${formatRupiah(biggestCategory.total)})`
              : "Mulai mencatat pos"}
          </p>
        </div>

        {/* Card 4: Total Seluruh Waktu */}
        <div className="rounded-2xl border border-border bg-card p-3 sm:p-4 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider">
              Akumulasi
            </span>
            <div className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-lg bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300">
              <Receipt className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            </div>
          </div>
          <p className="mt-2 text-base sm:text-xl font-black tracking-tight text-foreground truncate">
            {formatRupiah(totalExpenseAllTime)}
          </p>
          <p className="mt-0.5 text-[10px] sm:text-[11px] text-muted-foreground truncate">
            {allExpenses.length} transaksi
          </p>
        </div>
      </div>

      {/* Mobile View Switcher (Solves deep scrolling on mobile) */}
      <div className="flex lg:hidden p-1 rounded-2xl bg-muted/80 border border-border">
        <button
          type="button"
          onClick={() => setMobileTab("transactions")}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
            mobileTab === "transactions"
              ? "bg-background text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Receipt className="h-3.5 w-3.5" />
          <span>Riwayat Transaksi ({filteredExpenses.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("categories")}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${
            mobileTab === "categories"
              ? "bg-background text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <PieChart className="h-3.5 w-3.5" />
          <span>Alokasi Kategori</span>
        </button>
      </div>

      {/* Main Grid: Category Breakdown & Transaction History */}
      <div className="grid gap-6 lg:grid-cols-[1fr_1.8fr] min-w-0 w-full">
        {/* Left: Category Breakdown Bars */}
        <div
          className={`space-y-4 rounded-3xl border border-border bg-card p-3.5 sm:p-6 shadow-sm min-w-0 w-full overflow-hidden ${
            mobileTab === "categories" ? "block" : "hidden lg:block"
          }`}
        >
          <div className="flex items-center gap-2">
            <PieChart className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
              Alokasi Berdasarkan Kategori
            </h3>
          </div>

          <div className="space-y-3 pt-2">
            {sortedCategories.map(({ category, total, percentage }) => {
              const meta = EXPENSE_CATEGORIES.find((c) => c.id === category)
              return (
                <div key={category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="flex items-center gap-1.5">
                      <span>{meta?.emoji}</span>
                      <span>{meta?.label}</span>
                    </span>
                    <span className="font-bold text-foreground">
                      {formatRupiah(total)} <span className="text-muted-foreground font-normal">({percentage}%)</span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: accentColor,
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Right: Detailed Transactions with Filters */}
        <div
          className={`space-y-3 sm:space-y-4 rounded-3xl border border-border bg-card p-3.5 sm:p-6 shadow-sm min-w-0 w-full overflow-hidden ${
            mobileTab === "transactions" ? "block" : "hidden lg:block"
          }`}
        >
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="hidden sm:flex items-center gap-2">
              <Receipt className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                Riwayat Transaksi Pengeluaran
              </h3>
            </div>

            {/* Search Box */}
            <div className="relative w-full sm:w-60">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari transaksi..."
                className="w-full rounded-full border border-border bg-background py-1.5 pl-8 pr-3 text-xs placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          {/* Category Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar w-full max-w-full min-w-0">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`rounded-full px-3 py-1 text-xs font-medium shrink-0 transition-colors ${
                selectedCategory === "all"
                  ? "bg-foreground text-background font-bold"
                  : "border border-border bg-background text-muted-foreground hover:bg-muted"
              }`}
            >
              Semua Pos
            </button>
            {EXPENSE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium shrink-0 transition-colors flex items-center gap-1 ${
                  selectedCategory === cat.id
                    ? "bg-foreground text-background font-bold"
                    : "border border-border bg-background text-muted-foreground hover:bg-muted"
                }`}
              >
                <span>{cat.emoji}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>

          {/* Mobile-Native Transaction Items (No Broken Buttons) */}
          <div className="space-y-2.5 pt-1 max-h-[520px] overflow-y-auto pr-0.5">
            {filteredExpenses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border/80 p-8 text-center">
                <p className="text-xs font-semibold text-muted-foreground">
                  Tidak ada catatan pengeluaran yang cocok dengan filter.
                </p>
              </div>
            ) : (
              filteredExpenses.map(({ dateKey, item }) => {
                const catMeta = EXPENSE_CATEGORIES.find((c) => c.id === item.category)
                const payMeta = PAYMENT_METHODS.find((p) => p.id === item.paymentMethod)
                return (
                  <div
                    key={item.id}
                    onClick={() => onSelectDate(dateKey)}
                    className="group cursor-pointer rounded-2xl border border-border/70 bg-background/80 hover:bg-muted/40 p-3 sm:p-3.5 transition-all hover:border-primary/50 shadow-2xs active:scale-[0.99] w-full min-w-0"
                    title="Klik untuk membuka tanggal ini di Jurnal & Kalender"
                  >
                    {/* Top Row: Category Emoji + Title + Amount */}
                    <div className="flex items-start justify-between gap-2 min-w-0 w-full">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-muted text-sm sm:text-base shadow-2xs">
                          {catMeta?.emoji}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-foreground text-xs sm:text-sm truncate group-hover:text-primary transition-colors">
                            {item.title}
                          </p>
                          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground mt-0.5 flex-wrap">
                            <span className="rounded bg-muted px-1.5 py-0.5 font-medium shrink-0">
                              {catMeta?.label}
                            </span>
                            {payMeta && (
                              <span className="uppercase text-[9px] font-bold text-muted-foreground/80 shrink-0">
                                • {payMeta.label}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right: Amount */}
                      <div className="text-right shrink-0">
                        <span className="font-black text-rose-600 dark:text-rose-400 text-xs sm:text-sm whitespace-nowrap">
                          {formatRupiah(item.amount)}
                        </span>
                      </div>
                    </div>

                    {/* Bottom Row: Date & Time + Clean Link */}
                    <div className="mt-2.5 flex items-center justify-between border-t border-border/40 pt-2 text-[10px] text-muted-foreground min-w-0 w-full">
                      <div className="flex items-center gap-1.5 font-medium min-w-0 truncate">
                        <Calendar className="h-3 w-3 text-primary shrink-0" />
                        <span className="text-foreground/85 font-semibold truncate">{formatHumanDate(dateKey)}</span>
                        {item.time && <span className="shrink-0">• {item.time}</span>}
                      </div>

                      <div className="flex items-center gap-1 font-bold text-primary group-hover:underline shrink-0 ml-2">
                        <span>Buka Jurnal</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Tombol Catat Pengeluaran Tunggal di Bawah Daftar Catatan */}
          <div className="pt-3 border-t border-border/60 flex items-center justify-center w-full">
            <button
              type="button"
              onClick={() => onSelectDate(todayKeyStr)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl px-6 py-2.5 text-xs font-bold text-white shadow-xs transition-all hover:brightness-105 active:scale-98"
              style={{ backgroundColor: accentColor }}
            >
              <Plus className="h-4 w-4" />
              <span>Catat</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
