import { useState } from "react";
import { TrendingDown, TrendingUp, AlertTriangle, PieChart, DollarSign, Calendar } from "lucide-react";
import { Transaction } from "../types";
import { formatRupiah, getMonthYearLabel } from "../utils";

interface ReportsViewProps {
  transactions: Transaction[];
  categoryBudgets: { [category: string]: number };
}

export default function ReportsView({ transactions, categoryBudgets }: ReportsViewProps) {
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    // Default to current year-month
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });

  // Get distinct list of months in the transactions data to filter by
  const monthsList = Array.from(
    new Set(transactions.map((tx) => tx.date.substring(0, 7)))
  ).sort((a, b) => b.localeCompare(a));

  // If the current month is not in the list, manually append it at the beginning
  const currentMonthStr = new Date().toISOString().substring(0, 7);
  if (!monthsList.includes(currentMonthStr)) {
    monthsList.unshift(currentMonthStr);
  }

  // Filter current transactions matching the selected month
  const monthTxs = transactions.filter((tx) => tx.date.startsWith(selectedMonth));

  const totalIn = monthTxs.filter((tx) => tx.type === "pemasukan").reduce((sum, tx) => sum + tx.amount, 0);
  const totalOut = monthTxs.filter((tx) => tx.type === "pengeluaran").reduce((sum, tx) => sum + tx.amount, 0);
  const netBalance = totalIn - totalOut;

  // Breakdown expenses per category
  const expenseByCategory: { [cat: string]: number } = {};
  const expenseTxs = monthTxs.filter((tx) => tx.type === "pengeluaran");
  
  expenseTxs.forEach((tx) => {
    expenseByCategory[tx.category] = (expenseByCategory[tx.category] || 0) + tx.amount;
  });

  const expenseCategories = Object.keys(expenseByCategory).sort(
    (a, b) => expenseByCategory[b] - expenseByCategory[a]
  );

  // Math helper for daily average
  const getDaysInMonthForSelection = () => {
    const [year, month] = selectedMonth.split("-").map(Number);
    const d = new Date(year, month, 0);
    return d.getDate();
  };
  const activeDaysCount = getDaysInMonthForSelection();
  const dailyAverageSpend = totalOut > 0 ? Math.round(totalOut / activeDaysCount) : 0;

  return (
    <div className="space-y-6 pb-24">
      {/* Header and Month Selector Dropdown */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight">Laporan Keuangan</h2>
          <p className="text-xs text-slate-400 font-medium font-sans">Analisis mendalam pemasukan, pengeluaran & anggaran limit bulanan.</p>
        </div>

        <div>
          <select
            id="report-month-filter"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="bg-slate-900 border border-white/10 rounded-2xl py-2 px-4 text-xs font-bold text-white outline-none focus:border-emerald-500 transition-all cursor-pointer"
          >
            {monthsList.map((m) => {
              const [yr, mn] = m.split("-");
              const label = getMonthYearLabel(m);
              return (
                <option key={m} value={m} className="bg-slate-900">
                  {label} {yr}
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {/* Primary Month statistics overview cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Income Card */}
        <div className="bg-emerald-500/10 border border-emerald-500/20 backdrop-blur-md rounded-2xl p-4 flex gap-3.5 items-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
            <TrendingUp className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] text-zinc-400 uppercase font-black tracking-wider">Total Pemasukan</p>
            <h4 className="text-lg font-black text-white">{formatRupiah(totalIn)}</h4>
          </div>
        </div>

        {/* Expense Card */}
        <div className="bg-rose-500/10 border border-rose-500/20 backdrop-blur-md rounded-2xl p-4 flex gap-3.5 items-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400 border border-rose-500/25">
            <TrendingDown className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] text-zinc-400 uppercase font-black tracking-wider">Total Pengeluaran</p>
            <h4 className="text-lg font-black text-rose-300">{formatRupiah(totalOut)}</h4>
          </div>
        </div>

        {/* Daily average Card */}
        <div className="bg-blue-500/10 border border-blue-500/20 backdrop-blur-md rounded-2xl p-4 flex gap-3.5 items-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400 border border-blue-500/25">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] text-zinc-400 uppercase font-black tracking-wider">Rata-Rata Pengeluaran harian</p>
            <h4 className="text-lg font-black text-sky-200">{formatRupiah(dailyAverageSpend)} <span className="text-[10px] text-slate-400 font-bold">/ hari</span></h4>
          </div>
        </div>
      </div>

      {/* Percentage distribution graph / progress indicators */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Progressive percentages and stats breakdown */}
        <div className="bg-white/5 border border-white/10 backdrop-blur-md rounded-3xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <PieChart className="h-5 w-5 text-indigo-400" />
              <h3 className="font-bold text-base text-white">Distribusi Pengeluaran</h3>
            </div>
            <p className="text-xs text-slate-400 mb-6 font-sans">Proporsi pengeluaran per kategori yang tercatat bulan ini.</p>

            {expenseCategories.length === 0 ? (
              <p className="text-xs italic text-slate-500 py-10 text-center">Belum ada transaksi pengeluaran bulan ini.</p>
            ) : (
              <div className="space-y-4">
                {expenseCategories.map((cat) => {
                  const amt = expenseByCategory[cat];
                  const percent = totalOut > 0 ? Math.round((amt / totalOut) * 100) : 0;
                  const colorMap: { [key: string]: string } = {
                    "Makanan/Minuman": "bg-amber-400",
                    "Belanja": "bg-indigo-400",
                    "Utilitas": "bg-sky-400",
                    "Pendidikan": "bg-purple-400",
                    "Lainnya": "bg-slate-400"
                  };
                  const barColor = colorMap[cat] || "bg-slate-400";

                  return (
                    <div key={cat} className="space-y-1.5">
                      <div className="flex justify-between items-baseline text-xs">
                        <span className="font-bold text-slate-200">{cat}</span>
                        <div className="flex gap-2 text-slate-400 font-bold">
                          <span>{formatRupiah(amt)}</span>
                          <span>•</span>
                          <span className="text-white">{percent}%</span>
                        </div>
                      </div>
                      <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                        <div className={`h-full ${barColor} rounded-full`} style={{ width: `${percent}%` }}></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-8 border-t border-white/5 pt-4">
            <div className="flex justify-between text-xs font-bold text-slate-400">
              <span>Sisa Alokasi (Cashflow Net)</span>
              <span className={netBalance >= 0 ? "text-emerald-400" : "text-rose-400"}>
                {netBalance >= 0 ? "+" : ""} {formatRupiah(netBalance)}
              </span>
            </div>
          </div>
        </div>

        {/* Budget vs spending limit list */}
        <div className="bg-white/5 border border-white/10 backdrop-blur-md rounded-3xl p-6 shadow-xl">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-yellow-400" />
              Sisa Limit Anggaran (Budget)
            </h3>
          </div>
          <p className="text-xs text-slate-400 mb-6 font-sans">Kesesuaian pemakaian anggaran dengan limit yang Anda setel.</p>

          <div className="space-y-4">
            {["Makanan/Minuman", "Belanja", "Utilitas", "Pendidikan", "Lainnya"].map((cat) => {
              const limit = categoryBudgets[cat] || 0;
              const spent = expenseByCategory[cat] || 0;
              
              if (limit === 0) {
                return (
                  <div key={cat} className="flex justify-between items-center p-3 rounded-2xl bg-white/5 border border-white/5 text-xs text-slate-400">
                    <span className="font-bold text-slate-350">{cat}</span>
                    <span className="italic text-slate-600">Limit belum disetel</span>
                  </div>
                );
              }

              const percentUsed = Math.min(Math.round((spent / limit) * 100), 100);
              const exceeded = spent > limit;

              return (
                <div key={cat} className={`p-4 rounded-2xl border ${
                  exceeded
                    ? "bg-rose-500/10 border-rose-500/25 text-rose-100"
                    : "bg-white/5 border-white/10 text-slate-200"
                }`}>
                  <div className="flex justify-between items-center mb-1 text-xs font-bold">
                    <span>{cat}</span>
                    <span className={exceeded ? "text-rose-400" : "text-slate-300"}>
                      {formatRupiah(spent)} / {formatRupiah(limit)}
                    </span>
                  </div>

                  {/* Meter Progress */}
                  <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden mt-1.5">
                    <div
                      style={{ width: `${percentUsed}%` }}
                      className={`h-full rounded-full transition-all duration-300 ${
                        exceeded ? "bg-rose-500" : percentUsed > 80 ? "bg-yellow-500" : "bg-emerald-400"
                      }`}
                    />
                  </div>

                  {/* Warning label */}
                  {exceeded && (
                    <div className="flex items-center gap-1.5 text-[10px] text-rose-400 font-bold mt-2">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      <span>Melebihi Anggaran Sebesar {formatRupiah(spent - limit)}!</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
