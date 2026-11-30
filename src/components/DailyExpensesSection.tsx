import * as React from "react"
import {
  Banknote,
  Plus,
  Receipt,
  Trash2,
  Wallet,
  CreditCard,
  QrCode,
  ArrowLeftRight,
} from "lucide-react"
import type { ExpenseCategory, ExpenseItem, PaymentMethod } from "@/types/journal"
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  formatHumanDate,
  formatRupiah,
} from "@/lib/journal-storage"

interface DailyExpensesSectionProps {
  expenses: ExpenseItem[]
  onUpdateExpenses: (newExpenses: ExpenseItem[]) => void
  accentColor: string
  dateKey?: string
}

export const DailyExpensesSection: React.FC<DailyExpensesSectionProps> = ({
  expenses = [],
  onUpdateExpenses,
  accentColor,
  dateKey,
}) => {
  const [title, setTitle] = React.useState("")
  const [amount, setAmount] = React.useState("")
  const [category, setCategory] = React.useState<ExpenseCategory>("food")
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod>("qris")
  const [isAdding, setIsAdding] = React.useState(false)

  const totalExpenseToday = expenses.reduce((acc, curr) => acc + (curr.amount || 0), 0)

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault()
    const parsedAmount = Number(amount.replace(/[^0-9]/g, ""))
    if (!title.trim() || !parsedAmount || parsedAmount <= 0) return

    const now = new Date()
    const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`

    const newItem: ExpenseItem = {
      id: "exp_" + Date.now(),
      title: title.trim(),
      amount: parsedAmount,
      category,
      paymentMethod,
      time: timeStr,
    }

    onUpdateExpenses([newItem, ...expenses])
    setTitle("")
    setAmount("")
    setIsAdding(false)
  }

  const handleDeleteExpense = (id: string) => {
    onUpdateExpenses(expenses.filter((item) => item.id !== id))
  }

  const getCategoryMeta = (catId: ExpenseCategory) => {
    return EXPENSE_CATEGORIES.find((c) => c.id === catId) || EXPENSE_CATEGORIES[0]
  }

  const getPaymentLabel = (method?: PaymentMethod) => {
    return PAYMENT_METHODS.find((p) => p.id === method)?.label || "QRIS"
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-sm transition-all">
      {/* Header & Total */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm"
            style={{ backgroundColor: accentColor }}
          >
            <Wallet className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-bold tracking-tight text-foreground">
                Pengeluaran Hari Ini
              </h3>
              {dateKey && (
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-bold text-primary">
                  {formatHumanDate(dateKey)}
                </span>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {expenses.length} transaksi tercatat untuk tanggal ini
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground block">
              Total Hari Ini
            </span>
            <span className="text-base font-extrabold text-foreground sm:text-lg">
              {formatRupiah(totalExpenseToday)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsAdding(!isAdding)}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-transform active:scale-95"
            style={{ backgroundColor: accentColor }}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{isAdding ? "Batal" : "Catat"}</span>
          </button>
        </div>
      </div>

      {/* Add Expense Form */}
      {isAdding && (
        <form onSubmit={handleAddExpense} className="mt-4 space-y-3 rounded-xl border border-border/80 bg-muted/30 p-3.5 sm:p-4 animate-in fade-in duration-200">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Keterangan / Nama Pengeluaran
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Kopi pagi, Makan siang, Bensin..."
                required
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-base sm:text-xs font-medium placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Nominal (Rp)
              </label>
              <input
                type="text"
                value={amount}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^0-9]/g, "")
                  setAmount(val ? Number(val).toLocaleString("id-ID") : "")
                }}
                placeholder="0"
                required
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-base sm:text-xs font-semibold placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          {/* Category Selector */}
          <div>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Kategori
            </label>
            <div className="flex flex-wrap gap-1.5">
              {EXPENSE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all ${
                    category === cat.id
                      ? `${cat.color} ring-1 ring-offset-1`
                      : "border-border bg-background hover:bg-muted text-muted-foreground"
                  }`}
                >
                  <span>{cat.emoji}</span>
                  <span>{cat.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Payment Method Selector */}
          <div>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Metode Pembayaran
            </label>
            <div className="flex flex-wrap gap-1.5">
              {PAYMENT_METHODS.map((pm) => (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setPaymentMethod(pm.id)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all ${
                    paymentMethod === pm.id
                      ? "border-foreground bg-foreground text-background font-semibold"
                      : "border-border bg-background text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <span>{pm.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition-transform active:scale-95"
              style={{ backgroundColor: accentColor }}
            >
              Simpan Pengeluaran
            </button>
          </div>
        </form>
      )}

      {/* Expenses List */}
      <div className="mt-3.5 space-y-2">
        {expenses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/80 p-5 text-center">
            <Receipt className="mx-auto h-6 w-6 text-muted-foreground/50 mb-1" />
            <p className="text-xs font-medium text-muted-foreground">
              Belum ada pengeluaran dicatat hari ini.
            </p>
            <p className="text-[11px] text-muted-foreground/70">
              Disiplin mencatat adalah kunci ketenangan finansial.
            </p>
          </div>
        ) : (
          expenses.map((item) => {
            const cat = getCategoryMeta(item.category)
            return (
              <div
                key={item.id}
                className="group flex items-center justify-between rounded-xl border border-border/70 bg-background/60 p-2.5 text-xs transition-colors hover:bg-muted/40"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-base shadow-2xs">
                    {cat.emoji}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">
                      {item.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] text-muted-foreground">
                      <span className="rounded bg-muted px-1.5 py-0.5 font-medium whitespace-nowrap">
                        {cat.label}
                      </span>
                      {item.time && <span className="whitespace-nowrap">• {item.time}</span>}
                      <span className="whitespace-nowrap">• {getPaymentLabel(item.paymentMethod)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-bold text-foreground sm:text-sm">
                    {formatRupiah(item.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteExpense(item.id)}
                    className="opacity-0 group-hover:opacity-100 rounded-lg p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all"
                    title="Hapus pengeluaran"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
