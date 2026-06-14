import { useState } from "react";
import { Search, Calendar, ArrowUpRight, ArrowDownRight, Trash2 } from "lucide-react";
import { Transaction } from "../types";
import { formatRupiah, formatDateIndo } from "../utils";

interface TransactionsViewProps {
  transactions: Transaction[];
  onDeleteTransaction: (id: string) => void;
}

type ModeFilter = "semua" | "pemasukan" | "pengeluaran";

export default function TransactionsView({ transactions, onDeleteTransaction }: TransactionsViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeMode, setActiveMode] = useState<ModeFilter>("semua");

  // Filter transactions based on Query and Mode
  const filtered = transactions.filter((tx) => {
    // Search query match
    const notesMatch = tx.notes.toLowerCase().includes(searchQuery.toLowerCase());
    const valMatch = tx.amount.toString().includes(searchQuery);
    const categoryMatch = tx.category.toLowerCase().includes(searchQuery.toLowerCase());
    const queryMatches = notesMatch || valMatch || categoryMatch;

    // Mode match
    if (activeMode === "pemasukan") {
      return queryMatches && tx.type === "pemasukan";
    }
    if (activeMode === "pengeluaran") {
      return queryMatches && tx.type === "pengeluaran";
    }
    return queryMatches;
  });

  // Group by date
  // Sorted newest first
  const sortedTransactions = [...filtered].sort((a, b) => b.date.localeCompare(a.date));

  const grouped: { [date: string]: Transaction[] } = {};
  sortedTransactions.forEach((tx) => {
    if (!grouped[tx.date]) {
      grouped[tx.date] = [];
    }
    grouped[tx.date].push(tx);
  });

  // Unique sorted dates
  const dates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  return (
    <div className="space-y-6 pb-24">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-black text-white tracking-tight">Daftar Transaksi</h2>
        <p className="text-xs text-slate-400 font-medium">Cari dan kelola riwayat catatan finansial Anda.</p>
      </div>

      {/* Search Input */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
          <Search className="h-4 w-4" />
        </div>
        <input
          id="search-transactions-input"
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari deskripsi, kategori, atau jumlah..."
          className="w-full bg-white/5 border border-white/10 backdrop-blur-md rounded-2xl py-3 pl-10 pr-4 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500/50 transition-all font-medium"
        />
      </div>

      {/* Quick Filter Tabs */}
      <div className="flex bg-white/5 border border-white/10 backdrop-blur-md rounded-2xl p-1">
        {[
          { key: "semua", label: "Semua" },
          { key: "pemasukan", label: "Pemasukan (+)" },
          { key: "pengeluaran", label: "Pengeluaran (-)" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveMode(tab.key as ModeFilter)}
            className={`flex-1 text-center py-2 text-xs font-bold rounded-xl transition-all ${
              activeMode === tab.key
                ? "bg-white/10 text-white shadow-md border border-white/10"
                : "text-slate-400 hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Grouped Transaction List */}
      {dates.length === 0 ? (
        <div className="bg-white/5 border border-white/10 backdrop-blur-md rounded-3xl p-10 text-center text-slate-400 space-y-3">
          <Calendar className="h-10 w-10 mx-auto text-slate-550 opacity-60" />
          <p className="text-sm font-semibold">Tidak ditemukan transaksi.</p>
          <p className="text-xs text-slate-500">Silakan tambahkan data melalui tab Tambah (+) atau kirim chat AI.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {dates.map((date) => {
            // Group transactions subtotal calculation
            const dayTxs = grouped[date];
            const dayIn = dayTxs.filter((t) => t.type === "pemasukan").reduce((s, t) => s + t.amount, 0);
            const dayOut = dayTxs.filter((t) => t.type === "pengeluaran").reduce((s, t) => s + t.amount, 0);

            return (
              <div key={date} className="space-y-2">
                {/* Date Row Header */}
                <div className="flex items-center justify-between px-2">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-xs font-bold text-slate-100">{formatDateIndo(date)}</span>
                  </div>
                  <div className="flex gap-2 text-[10px] font-bold text-slate-400">
                    {dayIn > 0 && <span className="text-emerald-400">+{formatRupiah(dayIn)}</span>}
                    {dayIn > 0 && dayOut > 0 && <span>|</span>}
                    {dayOut > 0 && <span className="text-rose-400">-{formatRupiah(dayOut)}</span>}
                  </div>
                </div>

                {/* Date Transactions Card */}
                <div className="bg-white/5 border border-white/10 backdrop-blur-md rounded-2xl overflow-hidden divide-y divide-white/5">
                  {dayTxs.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between p-4 hover:bg-white/5 transition-all group"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`flex h-10 w-10 items-center justify-center rounded-xl font-bold text-xs ${
                          tx.type === "pemasukan"
                            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            : "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                        }`}>
                          {tx.category.substring(0, 2)}
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-white tracking-tight">
                            {tx.notes || tx.category}
                          </h4>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            {tx.category}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className={`text-sm font-black tracking-tight ${
                            tx.type === "pemasukan" ? "text-emerald-400" : "text-rose-400"
                          }`}>
                            {tx.type === "pemasukan" ? "+" : "-"} {formatRupiah(tx.amount)}
                          </p>
                        </div>
                        
                        <button
                          id={`del-tx-${tx.id}`}
                          onClick={() => onDeleteTransaction(tx.id)}
                          className="text-slate-500 hover:text-rose-400 p-1.5 rounded-lg opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-white/5 transition-all"
                          title="Hapus Transaksi"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
