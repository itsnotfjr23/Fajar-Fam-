import { useState } from "react";
import { Plus, Wallet, TrendingUp, TrendingDown, ArrowUpRight, ArrowDownRight, Calendar, Sparkles } from "lucide-react";
import { Transaction } from "../types";
import { formatRupiah, formatDateIndo } from "../utils";

interface DashboardViewProps {
  transactions: Transaction[];
  onNavigateToAdd: () => void;
  onOpenAIChat: () => void;
}

type FilterType = "today" | "7days" | "month" | "all";

export default function DashboardView({ transactions, onNavigateToAdd, onOpenAIChat }: DashboardViewProps) {
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");

  const getFilteredData = () => {
    const today = new Date();
    const todayStr = today.toISOString().substring(0, 10);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(today.getDate() - 7);

    const currentYearMonth = todayStr.substring(0, 7); // "YYYY-MM"

    return transactions.filter((tx) => {
      if (activeFilter === "today") {
        return tx.date === todayStr;
      }
      if (activeFilter === "7days") {
        const txDate = new Date(tx.date);
        return txDate >= sevenDaysAgo && txDate <= today;
      }
      if (activeFilter === "month") {
        return tx.date.startsWith(currentYearMonth);
      }
      return true; // all
    });
  };

  const filteredTx = getFilteredData();

  // Statistics
  const incomeTotal = filteredTx
    .filter((tx) => tx.type === "pemasukan")
    .reduce((sum, tx) => sum + tx.amount, 0);

  const expenseTotal = filteredTx
    .filter((tx) => tx.type === "pengeluaran")
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalBalance = incomeTotal - expenseTotal;

  // Monthly Cashflow helper
  const getMonthlyCashflowData = () => {
    // Collect the past 6 months data for comparison
    const monthsData: { [key: string]: { income: number; expense: number } } = {};
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

    // Populate last 6 months list dynamically
    const today = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; // "YYYY-MM"
      monthsData[key] = { income: 0, expense: 0 };
    }

    // Add transactions to corresponding months
    transactions.forEach((tx) => {
      const monthKey = tx.date.substring(0, 7); // "YYYY-MM"
      if (monthsData[monthKey]) {
        if (tx.type === "pemasukan") {
          monthsData[monthKey].income += tx.amount;
        } else {
          monthsData[monthKey].expense += tx.amount;
        }
      }
    });

    return Object.entries(monthsData).map(([key, value]) => {
      const [year, month] = key.split("-");
      const monthIdx = parseInt(month, 10) - 1;
      const shortYear = year.substring(2);
      return {
        label: `${monthNames[monthIdx]} '${shortYear}`,
        ...value,
      };
    });
  };

  const cashflowData = getMonthlyCashflowData();
  const maxVal = Math.max(...cashflowData.flatMap((d) => [d.income, d.expense]), 100000);

  // 5 Latest Transactions
  const latestTransactions = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
    .slice(0, 5);

  return (
    <div className="space-y-6 pb-20">
      {/* Brand & Greeting */}
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs uppercase font-bold tracking-wider text-zinc-500">Aplikasi Keuangan</span>
          <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
            Fajar Fam<span className="text-emerald-500 font-sans">$$$</span>
          </h1>
        </div>

        {/* AI Quick chat triggers */}
        <button
          id="quick-ai-btn"
          onClick={onOpenAIChat}
          className="flex items-center gap-1.5 rounded-xl bg-yellow-500/10 hover:bg-yellow-500/15 text-yellow-600 dark:text-yellow-400 border border-yellow-500/25 px-3 py-2 text-xs font-bold transition transform active:scale-95"
        >
          <Sparkles className="h-4 w-4 text-yellow-500 animate-pulse" />
          <span>Tanya AI 🤖</span>
        </button>
      </div>

      {/* Date Filter Tabs */}
      <div className="flex rounded-xl bg-zinc-150/70 p-1 dark:bg-zinc-850/60 border border-zinc-200/50 dark:border-zinc-800/40">
        {[
          { key: "today", label: "Hari Ini" },
          { key: "7days", label: "7 Hari" },
          { key: "month", label: "Bulan Ini" },
          { key: "all", label: "Semua" },
        ].map((item) => (
          <button
            key={item.key}
            onClick={() => setActiveFilter(item.key as FilterType)}
            className={`flex-1 text-center py-2 text-xs font-semibold rounded-lg transition-all ${
              activeFilter === item.key
                ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-white"
                : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Primary Balance Widget */}
      <div className="relative overflow-hidden rounded-2xl bg-zinc-900 text-white p-6 shadow-xl dark:bg-black border border-zinc-850">
        {/* Background glow decorator */}
        <div className="absolute right-0 top-0 -mr-12 -mt-12 h-40 w-40 rounded-full bg-emerald-500/10 blur-3xl"></div>

        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <span className="text-xs text-zinc-400 font-semibold tracking-wider uppercase">
              Total Saldo Keseluruhan
            </span>
            <div className="flex items-baseline gap-1">
              <h2 className="text-3xl font-extrabold tracking-tight">
                {formatRupiah(totalBalance)}
              </h2>
            </div>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white border border-white/5">
            <Wallet className="h-5 w-5" />
          </div>
        </div>

        {/* Horizontal flow division */}
        <div className="mt-8 grid grid-cols-2 gap-4 border-t border-zinc-800 pt-5">
          <div className="flex gap-2.5 items-center">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/10">
              <TrendingUp className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider">Pemasukan</p>
              <p className="text-base font-extrabold text-emerald-400 tracking-tight">
                {formatRupiah(incomeTotal)}
              </p>
            </div>
          </div>

          <div className="flex gap-2.5 items-center">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/10">
              <TrendingDown className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] text-zinc-400 uppercase font-bold tracking-wider">Pengeluaran</p>
              <p className="text-base font-extrabold text-rose-400 tracking-tight">
                {formatRupiah(expenseTotal)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* SVG Bar Chart visualizer */}
      <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800/80 dark:bg-zinc-900 shadow-sm">
        <h3 className="text-sm font-bold text-zinc-900 dark:text-white mb-1 tracking-tight">Arus Kas Bulanan</h3>
        <p className="text-xs text-zinc-400 mb-6">Pemasukan vs Pengeluaran 6 bulan terakhir</p>

        {/* Custom Graph */}
        <div className="relative w-full">
          <div className="flex item-end justify-between h-48 gap-3 items-end pt-4 pb-2 px-1 border-b border-zinc-100 dark:border-zinc-800">
            {cashflowData.map((d, idx) => {
              // Calculate proportion heights
              const incomeHeight = maxVal > 0 ? (d.income / maxVal) * 100 : 0;
              const expenseHeight = maxVal > 0 ? (d.expense / maxVal) * 100 : 0;

              return (
                <div key={idx} className="flex-1 flex flex-col items-center h-full justify-end group">
                  {/* Tooltip Hover detail */}
                  <div className="absolute top-0 opacity-0 group-hover:opacity-100 bg-zinc-900 dark:bg-white text-white dark:text-black text-[10px] font-bold py-1 px-2 rounded-lg shadow pointer-events-none transition duration-150 transform -translate-y-4 flex gap-2">
                    <span className="text-emerald-400 font-extrabold">In: {formatRupiah(d.income)}</span>
                    <span className="text-rose-400 font-extrabold">Out: {formatRupiah(d.expense)}</span>
                  </div>

                  {/* Dual Bar components */}
                  <div className="flex gap-1 items-end w-full max-w-[40px] h-full justify-center">
                    {/* Income Bar */}
                    <div
                      style={{ height: `${Math.max(incomeHeight, 2)}%` }}
                      className="w-3.5 bg-emerald-500 rounded-t-md transition-all duration-500 hover:opacity-80 cursor-pointer"
                    />
                    {/* Expense Bar */}
                    <div
                      style={{ height: `${Math.max(expenseHeight, 2)}%` }}
                      className="w-3.5 bg-rose-500 rounded-t-md transition-all duration-500 hover:opacity-80 cursor-pointer"
                    />
                  </div>

                  {/* Horizontal Axis label */}
                  <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 mt-2 whitespace-nowrap">
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Legends representation */}
        <div className="flex gap-4 justify-center mt-4">
          <div className="flex items-center gap-1.5 text-xs text-zinc-500 font-semibold dark:text-zinc-400">
            <span className="h-3.5 w-3.5 rounded-md bg-emerald-500 block" />
            <span>Pemasukan</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-zinc-500 font-semibold dark:text-zinc-400">
            <span className="h-3.5 w-3.5 rounded-md bg-rose-500 block" />
            <span>Pengeluaran</span>
          </div>
        </div>
      </div>

      {/* 5 Latest Transactions */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-md font-bold tracking-tight text-zinc-900 dark:text-white">
            5 Transaksi Terakhir
          </h3>
          <button
            id="see-all-tx-dashboard"
            onClick={onNavigateToAdd}
            className="text-xs font-bold text-zinc-500 hover:text-zinc-950 dark:hover:text-white flex items-center gap-0.5"
          >
            <Plus className="h-3.5 w-3.5" /> Pencatatan Baru
          </button>
        </div>

        {latestTransactions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 p-8 text-center text-zinc-400 space-y-2">
            <Calendar className="h-8 w-8 mx-auto text-zinc-300" />
            <p className="text-xs font-medium">Belum ada transaksi terdaftar.</p>
            <button
              onClick={onNavigateToAdd}
              className="mt-2 text-xs font-bold text-emerald-500 underline"
            >
              Tambah Transaksi Pertama
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {latestTransactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between rounded-xl border border-zinc-150/65 bg-white p-3.5 shadow-sm dark:border-zinc-800/60 dark:bg-zinc-900"
              >
                <div className="flex items-center gap-3">
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl font-bold text-sm ${
                    tx.type === "pemasukan"
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
                      : "bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400"
                  }`}>
                    {tx.category.substring(0, 2)}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-zinc-900 dark:text-white tracking-tight">
                      {tx.notes || tx.category}
                    </h4>
                    <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 font-semibold uppercase">
                      <span>{tx.category}</span>
                      <span>•</span>
                      <span>{formatDateIndo(tx.date)}</span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <span className={`text-sm font-extrabold tracking-tight ${
                    tx.type === "pemasukan" ? "text-emerald-500" : "text-rose-500"
                  }`}>
                    {tx.type === "pemasukan" ? "+" : "-"} {formatRupiah(tx.amount)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
