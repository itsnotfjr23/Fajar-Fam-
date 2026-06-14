import { useState, FormEvent } from "react";
import { PlusCircle, ArrowDownCircle, ArrowUpCircle, Check, HelpCircle } from "lucide-react";
import { Transaction, TransactionType } from "../types";

interface AddTransactionViewProps {
  onAddTransaction: (tx: Omit<Transaction, "id">) => void;
  categoryBudgets: { [category: string]: number };
  transactions: Transaction[];
}

const INCOME_CATEGORIES = ["Gaji", "Hadiah", "Hibah", "Lainnya"];
const EXPENSE_CATEGORIES = ["Makanan/Minuman", "Belanja", "Utilitas", "Pendidikan", "Lainnya"];

export default function AddTransactionView({ onAddTransaction, categoryBudgets, transactions }: AddTransactionViewProps) {
  const [type, setType] = useState<TransactionType>("pengeluaran");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [date, setDate] = useState(() => new Date().toISOString().substring(0, 10));
  const [notes, setNotes] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  // Quick amount additions helpers
  const amountShortcuts = [10000, 25000, 50000, 100000, 250000, 500000];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount.replace(/[^0-9]/g, ""));
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      alert("Masukkan nominal transaksi yang valid.");
      return;
    }

    onAddTransaction({
      type,
      amount: parsedAmount,
      category,
      date,
      notes: notes.trim()
    });

    // Reset state & show Toast success indicators briefly
    setAmount("");
    setNotes("");
    setIsSuccess(true);
    setTimeout(() => {
      setIsSuccess(false);
    }, 2500);
  };

  const handleShortcutClick = (val: number) => {
    setAmount(val.toString());
  };

  const handleTypeChange = (newType: TransactionType) => {
    setType(newType);
    setCategory(newType === "pemasukan" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
  };

  // Preview warning if over budget limit for category
  const targetBudget = categoryBudgets[category] || 0;
  const currentMonth = date.substring(0, 7); // YYYY-MM
  const spentThisMonth = transactions
    .filter((tx) => tx.type === "pengeluaran" && tx.category === category && tx.date.startsWith(currentMonth))
    .reduce((sum, tx) => sum + tx.amount, 0);

  const testNewAmount = parseFloat(amount) || 0;
  const isApproachingLimit = type === "pengeluaran" && targetBudget > 0 && (spentThisMonth + testNewAmount) > targetBudget;

  return (
    <div className="space-y-6 pb-24">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-black text-white tracking-tight">Catat Transaksi</h2>
        <p className="text-xs text-slate-400 font-medium">Rekam pengeluaran atau pemasukan baru Anda secara manual.</p>
      </div>

      {isSuccess && (
        <div className="animation-fade-in flex items-center gap-3 bg-emerald-500/20 border border-emerald-500/30 text-emerald-100 p-4 rounded-2xl">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-white font-black text-lg">
            <Check className="h-4 w-4" />
          </div>
          <div>
            <h5 className="text-sm font-bold">Sukses Mencatat!</h5>
            <p className="text-xs text-emerald-300">Transaksi dicatatkan otomatis ke dalam saldo utama.</p>
          </div>
        </div>
      )}

      {/* Main Form Container */}
      <div className="bg-white/5 border border-white/10 backdrop-blur-md rounded-3xl p-6 shadow-2xl relative overflow-hidden">
        <form onSubmit={handleSubmit} className="space-y-5">
          
          {/* Segmented Type Controller */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-2 uppercase tracking-wide">Pilih Jenis Transaksi</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleTypeChange("pengeluaran")}
                className={`flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl border text-sm font-bold transition-all ${
                  type === "pengeluaran"
                    ? "bg-rose-500/20 border-rose-500 text-rose-300 shadow-md"
                    : "bg-white/5 border-white/5 text-slate-400 hover:text-white"
                }`}
              >
                <ArrowDownCircle className="h-4 w-4" />
                <span>Pengeluaran</span>
              </button>

              <button
                type="button"
                className={`flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl border text-sm font-bold transition-all ${
                  type === "pemasukan"
                    ? "bg-emerald-500/20 border-emerald-500 text-emerald-300 shadow-md"
                    : "bg-white/5 border-white/5 text-slate-400 hover:text-white"
                }`}
                onClick={() => handleTypeChange("pemasukan")}
              >
                <ArrowUpCircle className="h-4 w-4" />
                <span>Pemasukan</span>
              </button>
            </div>
          </div>

          {/* Nominal Input with Rp Symbol overlay */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-2 uppercase tracking-wide">Jumlah (Rupiah)</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-base font-bold text-slate-400">
                Rp
              </span>
              <input
                id="manual-input-amount"
                type="number"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value.replace(/[^0-9]/g, ""))}
                placeholder="0"
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-4.5 pl-12 pr-4 text-2xl font-black text-white placeholder-slate-650 focus:outline-none focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400 transition"
              />
            </div>

            {/* Nominal Shortcuts */}
            <div className="flex flex-wrap gap-2 mt-2.5">
              {amountShortcuts.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleShortcutClick(val)}
                  className="bg-white/5 border border-white/10 hover:bg-white/15 hover:border-white/20 active:scale-95 text-[11px] font-bold text-slate-300 px-3 py-2 rounded-xl transition"
                >
                  +{val.toLocaleString("id-ID")}
                </button>
              ))}
            </div>
          </div>

          {/* Sub Row : Kategori & Tanggal */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Category Dropdown Selection */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-2 uppercase tracking-wide">Kategori</label>
              <select
                id="manual-input-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-900 border border-white/10 rounded-2xl py-3 px-4 text-sm text-slate-200 outline-none focus:border-emerald-500 transition font-semibold appearance-none"
                style={{ backgroundImage: "linear-gradient(45deg, transparent 50%, gray 50%), linear-gradient(135deg, gray 50%, transparent 50%)", backgroundPosition: "calc(100% - 20px) calc(1em + 2px), calc(100% - 15px) calc(1em + 2px)", backgroundSize: "5px 5px, 5px 5px", backgroundRepeat: "no-repeat" }}
              >
                {(type === "pemasukan" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((cat) => (
                  <option key={cat} value={cat} className="bg-slate-900 text-white font-medium">
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Date field */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-2 uppercase tracking-wide">Tanggal Transaksi</label>
              <input
                id="manual-input-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-4 text-sm text-white focus:outline-none focus:border-emerald-500 transition font-semibold"
              />
            </div>
          </div>

          {/* Budget Limit Warning Indicator */}
          {isApproachingLimit && (
            <div className="p-3.5 bg-yellow-500/10 border border-yellow-500/25 rounded-2xl text-xs text-yellow-300 font-medium leading-relaxed">
              ⚠️ <strong>Pemberitahuan Limit:</strong> Pengeluaran Anda untuk kategori <strong>{category}</strong> bulan ini berkisar {spentThisMonth.toLocaleString("id-ID")}. Menambah transaksi ini akan melebihi anggaran limit ({targetBudget.toLocaleString("id-ID")}).
            </div>
          )}

          {/* Description / Notes text field */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-2 uppercase tracking-wide">Catatan / Deskripsi</label>
            <input
              id="manual-input-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Makan siang di warteg, Gaji bonus, cicilan motor"
              maxLength={120}
              className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 px-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition"
            />
          </div>

          {/* Submit action button */}
          <button
            id="save-transaction-btn"
            type="submit"
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-tr from-emerald-400 to-blue-500 hover:to-blue-600 active:scale-[0.98] text-white py-4 px-6 rounded-2xl font-bold transition shadow-lg shadow-emerald-500/10 cursor-pointer"
          >
            <PlusCircle className="h-5 w-5" />
            <span>Simpan Catatan Transaksi</span>
          </button>

        </form>
      </div>
    </div>
  );
}
