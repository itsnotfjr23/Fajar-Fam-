/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { Sparkles, MessageSquare, Plus, Home, FileText, Settings, ListCollapse } from "lucide-react";
import { Transaction, AppSettings, GoogleUser } from "./types";
import DashboardView from "./components/DashboardView";
import TransactionsView from "./components/TransactionsView";
import AddTransactionView from "./components/AddTransactionView";
import ReportsView from "./components/ReportsView";
import SettingsView from "./components/SettingsView";
import AIDrawerChat from "./components/AIDrawerChat";
import { formatRupiah, triggerHaptic } from "./utils";

const STORAGE_TX_KEY = "fajar_fam_transactions_v2";
const STORAGE_SETTINGS_KEY = "fajar_fam_settings_v2";

const INITIAL_TRANSACTIONS: Transaction[] = [
  { id: "init-tx-1", type: "pemasukan", amount: 12500000, category: "Gaji", date: "2026-06-01", notes: "Gaji Bulanan Utama" },
  { id: "init-tx-2", type: "pengeluaran", amount: 850000, category: "Belanja", date: "2026-06-03", notes: "Belanja Bulanan Sembako" },
  { id: "init-tx-3", type: "pengeluaran", amount: 150000, category: "Utilitas", date: "2026-06-05", notes: "Tagihan Internet IndiHome" },
  { id: "init-tx-4", type: "pemasukan", amount: 450000, category: "Hadiah", date: "2026-06-10", notes: "Hadiah Ulang Tahun dari Kakak" },
  { id: "init-tx-5", type: "pengeluaran", amount: 25000, category: "Makanan/Minuman", date: "2026-06-14", notes: "Beli Bakso Urat & Es Jeruk" },
];

const DEFAULT_SETTINGS: AppSettings = {
  theme: "dark",
  budgets: {
    "Makanan/Minuman": 1500000,
    "Belanja": 2000000,
    "Utilitas": 1000000,
    "Pendidikan": 1500000,
    "Lainnya": 1000000,
  },
  googleClientId: "",
};

const fetchGoogleProfile = async (token: string): Promise<GoogleUser> => {
  const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!res.ok) {
    throw new Error("Gagal mengambil profil Google.");
  }
  const data = await res.json();
  return {
    name: data.name || "User",
    email: data.email || "",
    picture: data.picture || "",
  };
};

interface BudgetNotification {
  type: "warning" | "danger";
  category: string;
  message: string;
  spent: number;
  limit: number;
}

export default function App() {
  // Load State from LocalStorage or default fallback
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_TX_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.error("Local storage parse fail:", e);
    }
    return INITIAL_TRANSACTIONS;
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_SETTINGS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        // Ensure theme is always dark
        parsed.theme = "dark";
        return parsed;
      }
    } catch (e) {
      console.error("Local storage load fail:", e);
    }
    return DEFAULT_SETTINGS;
  });

  const [activeTab, setActiveTabState] = useState<"dashboard" | "transaksi" | "tambah" | "laporan" | "pengaturan">("dashboard");
  const setActiveTab = (tab: "dashboard" | "transaksi" | "tambah" | "laporan" | "pengaturan") => {
    triggerHaptic(10);
    setActiveTabState(tab);
  };
  const [isAIChatOpen, setIsAIChatOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [activeNotification, setActiveNotification] = useState<BudgetNotification | null>(null);
  
  // PWA/Android Installation Triggers
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);

  useEffect(() => {
    const handleBeforePrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };
    window.addEventListener("beforeinstallprompt", handleBeforePrompt);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforePrompt);
    };
  }, []);

  const handleInstallPWA = async () => {
    triggerHaptic(15);
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    try {
      const { outcome } = await deferredPrompt.userChoice;
      console.log("PWA install outcome:", outcome);
    } catch (err) {
      console.error(err);
    }
    setDeferredPrompt(null);
    setIsInstallable(false);
  };

  // Sync to LocalStorage whenever transactions change
  useEffect(() => {
    localStorage.setItem(STORAGE_TX_KEY, JSON.stringify(transactions));
  }, [transactions]);

  // Sync settings when modified
  useEffect(() => {
    localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    document.documentElement.classList.add("dark");
  }, [settings]);

  // Load Google Profile on mount if token exists
  useEffect(() => {
    const token = localStorage.getItem("fajar_google_access_token");
    if (token && !settings.googleProfile) {
      fetchGoogleProfile(token)
        .then((profile) => {
          setSettings((prev) => ({
            ...prev,
            googleProfile: profile,
          }));
        })
        .catch((err) => {
          console.warn("Stale Google token on mount:", err);
          localStorage.removeItem("fajar_google_access_token");
        });
    }
  }, []);

  // Listener to capture Google access token from OAuth popup
  useEffect(() => {
    const handleOAuthMessage = async (event: MessageEvent) => {
      if (
        (event.data?.type === "GOOGLE_SHEETS_AUTH_SUCCESS" || event.data?.type === "GOOGLE_AUTH_SUCCESS") &&
        event.data?.token
      ) {
        const token = event.data.token;
        localStorage.setItem("fajar_google_access_token", token);
        
        try {
          const profile = await fetchGoogleProfile(token);
          setSettings((prev) => ({
            ...prev,
            googleProfile: profile,
          }));
        } catch (err: any) {
          alert("Gagal memuat profil Google: " + err.message);
        }
      }
    };
    window.addEventListener("message", handleOAuthMessage);

    // If pathname is oauth callback, grab dynamic hash and close popup
    const isCallback = ["/oauth-callback", "/oauth-sheets-callback"].includes(window.location.pathname);
    if (isCallback) {
      const hash = window.location.hash;
      if (hash) {
        const params = new URLSearchParams(hash.substring(1));
        const accessToken = params.get("access_token");
        if (accessToken) {
          if (window.opener) {
            window.opener.postMessage({ type: "GOOGLE_AUTH_SUCCESS", token: accessToken }, "*");
            window.close();
          }
        }
      }
    }

    return () => {
      window.removeEventListener("message", handleOAuthMessage);
    };
  }, []);

   const handleAddTransaction = (newTx: Omit<Transaction, "id">) => {
    triggerHaptic(15);
    const freshTx: Transaction = {
      ...newTx,
      id: "tx-" + Math.random().toString(36).substring(2, 9),
    };
    
    // Check Budget Limit warnings (<10% sisa or over limit)
    if (newTx.type === "pengeluaran") {
      const budgetLimit = settings.budgets[newTx.category] || 0;
      if (budgetLimit > 0) {
        const currentMonth = newTx.date.substring(0, 7);
        const spentBefore = transactions
          .filter((t) => t.type === "pengeluaran" && t.category === newTx.category && t.date.startsWith(currentMonth))
          .reduce((sum, t) => sum + t.amount, 0);

        const spentAfter = spentBefore + newTx.amount;
        const ninetyPercentLimit = budgetLimit * 0.9;

        if (spentBefore < budgetLimit && spentAfter >= budgetLimit) {
          triggerHaptic(40);
          setActiveNotification({
            type: "danger",
            category: newTx.category,
            message: `Anggaran "${newTx.category}" Terlampaui!`,
            spent: spentAfter,
            limit: budgetLimit,
          });
        } else if (spentBefore < ninetyPercentLimit && spentAfter >= ninetyPercentLimit && spentAfter < budgetLimit) {
          triggerHaptic(30);
          setActiveNotification({
            type: "warning",
            category: newTx.category,
            message: `Anggaran "${newTx.category}" Sisa Kurang Dari 10%!`,
            spent: spentAfter,
            limit: budgetLimit,
          });
        }
      }
    }

    const updated = [freshTx, ...transactions];
    setTransactions(updated);
  };

  const handleDeleteTransaction = (id: string) => {
    if (confirm("Apakah Anda yakin ingin menghapus transaksi ini?")) {
      triggerHaptic(22);
      const updated = transactions.filter((tx) => tx.id !== id);
      setTransactions(updated);
    }
  };

  const handleUpdateSettings = (newSettings: Partial<AppSettings>) => {
    setSettings((prev) => ({
      ...prev,
      ...newSettings,
    }));
  };

  // Render callback state loading center page
  const isCallbackPath = ["/oauth-callback", "/oauth-google-callback", "/oauth-sheets-callback"].includes(window.location.pathname);
  if (isCallbackPath) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-8 font-sans">
        <div className="bg-slate-950 border border-zinc-800 rounded-3xl p-8 max-w-sm text-center space-y-4 shadow-2xl">
          <div className="animate-spin h-8 w-8 border-4 border-emerald-500 border-t-transparent rounded-full mx-auto" />
          <h3 className="text-lg font-bold">Menghubungkan ke Google...</h3>
          <p className="text-xs text-slate-400 font-medium">Autentikasi Google berhasil! Halaman ini akan menutup otomatis.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-slate-100 font-sans relative overflow-x-hidden bg-slate-950">
      
      {/* Background Mesh Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-emerald-500/10 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Main container scaling */}
      <div className="max-w-2xl mx-auto px-4 py-6 md:py-10 z-10 relative min-h-screen flex flex-col justify-between">
        
        {/* Top Header info */}
        <header className="flex justify-between items-center mb-8 bg-white/5 border border-white/10 backdrop-blur-md rounded-2xl px-5 py-4.5 shadow-sm">
          <div>
            <h1 className="text-xl font-black tracking-tight text-white flex items-center gap-1.2">
              FAJAR FAM<span className="text-emerald-400 font-sans">$$$</span>
            </h1>
            <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest leading-none mt-0.5">Asisten Catat Keuangan</p>
          </div>

          <div className="flex items-center gap-3">
            {/* Google Profile Badge */}
            {settings.googleProfile ? (
              <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-full pl-2 pr-3.5 py-1.5 hover:bg-white/10 transition group cursor-pointer relative" onClick={() => setActiveTab("pengaturan")}>
                {settings.googleProfile.picture ? (
                  <img 
                    src={settings.googleProfile.picture} 
                    alt={settings.googleProfile.name} 
                    className="w-6 h-6 rounded-full border border-white/15"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-450 flex items-center justify-center text-[10px] font-bold border border-emerald-500/10">
                    {settings.googleProfile.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex flex-col text-left">
                  <span className="text-[10px] font-bold text-white leading-none max-w-[80px] truncate">{settings.googleProfile.name}</span>
                  <span className="text-[8px] text-zinc-400 leading-none mt-0.5 truncate max-w-[80px]">{settings.googleProfile.email}</span>
                </div>
              </div>
            ) : (
              <div 
                onClick={() => setActiveTab("pengaturan")}
                className="flex items-center gap-1.5 bg-zinc-900 border border-zinc-800 rounded-full px-3 py-1.5 text-[10px] font-bold text-zinc-400 hover:text-white hover:border-zinc-700 cursor-pointer transition select-none"
                title="Klik untuk Login dengan Akun Google"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-zinc-650" />
                <span>Belum Login</span>
              </div>
            )}

            <button
              id="ai-sparkles-trigger"
              onClick={() => setIsAIChatOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-yellow-500/15 hover:bg-yellow-500/25 text-yellow-450 transition active:scale-95 border border-yellow-500/15 cursor-pointer"
              title="Asisten Kecerdasan AI Fajar"
            >
              <Sparkles className="h-4.5 w-4.5 text-yellow-500" />
            </button>
          </div>
        </header>

        {/* View Router */}
        <main className="flex-1">
          {activeTab === "dashboard" && (
            <DashboardView
              transactions={transactions}
              onNavigateToAdd={() => setActiveTab("tambah")}
              onOpenAIChat={() => setIsAIChatOpen(true)}
            />
          )}

          {activeTab === "transaksi" && (
            <TransactionsView
              transactions={transactions}
              onDeleteTransaction={handleDeleteTransaction}
            />
          )}

          {activeTab === "tambah" && (
            <AddTransactionView
              onAddTransaction={handleAddTransaction}
              categoryBudgets={settings.budgets}
              transactions={transactions}
            />
          )}

          {activeTab === "laporan" && (
            <ReportsView
              transactions={transactions}
              categoryBudgets={settings.budgets}
            />
          )}

          {activeTab === "pengaturan" && (
            <SettingsView
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              transactions={transactions}
              isInstallable={isInstallable}
              onInstallPWA={handleInstallPWA}
            />
          )}
        </main>

        {/* BOTTOM FLOATING NAV BAR - FROSTED GLASS */}
        <div className="fixed bottom-0 left-0 w-full p-4 flex flex-col items-center gap-4 z-40 pointer-events-none">
          
          {/* Quick inline chat launcher pill */}
          <div className="w-full max-w-sm bg-black/60 backdrop-blur-2xl border border-zinc-800/60 rounded-full p-1.5 flex items-center shadow-2xl pointer-events-auto">
            <div className="pl-3.5 pr-2.5 text-yellow-450">
              <Sparkles className="w-4 h-4 text-yellow-500 animate-pulse" />
            </div>
            <input
              id="ai-quick-query-input"
              type="text"
              readOnly
              onClick={() => setIsAIChatOpen(true)}
              placeholder="Asisten AI: 'beli bakso 5rb'..."
              className="bg-transparent border-none focus:outline-none text-xs text-white placeholder-slate-500 flex-1 py-1.5 cursor-pointer outline-none"
            />
            <button
              onClick={() => setIsAIChatOpen(true)}
              className="bg-white text-black hover:opacity-90 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer"
            >
              Kirim AI
            </button>
          </div>

          {/* Core navigation container */}
          <nav className="w-full max-w-lg bg-zinc-900/60 backdrop-blur-2xl border border-zinc-800/65 rounded-full px-5 py-2.5 flex justify-between items-center shadow-2xl pointer-events-auto">
            
            {/* Dashboard Tab */}
            <button
              id="nav-tab-dashboard"
              onClick={() => setActiveTab("dashboard")}
              className={`flex flex-col items-center gap-0.5 transition cursor-pointer ${
                activeTab === "dashboard" ? "text-emerald-400 scale-105 font-bold" : "text-slate-400"
              }`}
            >
              <Home className="w-5.2 h-5.2" />
              <span className="text-[9px] font-sans uppercase tracking-tight">Dashboard</span>
            </button>

            {/* Transaksi Tab */}
            <button
              id="nav-tab-transaksi"
              onClick={() => setActiveTab("transaksi")}
              className={`flex flex-col items-center gap-0.5 transition cursor-pointer ${
                activeTab === "transaksi" ? "text-emerald-400 scale-105 font-bold" : "text-slate-400"
              }`}
            >
              <ListCollapse className="w-5.2 h-5.2" />
              <span className="text-[9px] font-sans uppercase tracking-tight">Transaksi</span>
            </button>

            {/* Central addition trigger */}
            <div className="-mt-9">
              <button
                id="nav-tab-tambah"
                onClick={() => setActiveTab("tambah")}
                className={`w-14 h-14 bg-gradient-to-br from-emerald-400 to-blue-500 rounded-full flex items-center justify-center text-white scale-110 active:scale-95 transition-all shadow-xl shadow-emerald-500/10 border-4 border-zinc-950 ring-2 ring-emerald-500/20 hover:brightness-105 cursor-pointer ${
                  activeTab === "tambah" ? "ring-2 ring-white scale-115 rotate-45" : ""
                }`}
                title="Pencatatan Baru"
              >
                <Plus className="w-7 h-7" strokeWidth={3} />
              </button>
            </div>

            {/* Laporan Tab */}
            <button
              id="nav-tab-laporan"
              onClick={() => setActiveTab("laporan")}
              className={`flex flex-col items-center gap-0.5 transition cursor-pointer ${
                activeTab === "laporan" ? "text-emerald-400 scale-105 font-bold" : "text-slate-400"
              }`}
            >
              <FileText className="w-5.2 h-5.2" />
              <span className="text-[9px] font-sans uppercase tracking-tight">Laporan</span>
            </button>

            {/* Setelan Tab */}
            <button
              id="nav-tab-pengaturan"
              onClick={() => setActiveTab("pengaturan")}
              className={`flex flex-col items-center gap-0.5 transition cursor-pointer ${
                activeTab === "pengaturan" ? "text-emerald-400 scale-105 font-bold" : "text-slate-400"
              }`}
            >
              <Settings className="w-5.2 h-5.2" />
              <span className="text-[9px] font-sans uppercase tracking-tight">Setelan</span>
            </button>

          </nav>
        </div>

        {/* AI INTERACTIVE CHAT ENGINE DRAWER */}
        <AIDrawerChat
          isOpen={isAIChatOpen}
          onClose={() => setIsAIChatOpen(false)}
          onAddTransaction={handleAddTransaction}
        />

      </div>

      {/* FLOATING BUDGET NOTIFICATION POPUP MODAL */}
      {activeNotification && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm bg-slate-900 border-2 border-amber-500/30 rounded-3xl p-6 shadow-2xl relative space-y-4">
            <div className={`p-3.5 rounded-full w-14 h-14 flex items-center justify-center mx-auto ${
              activeNotification.type === "danger" ? "bg-rose-500/25 text-rose-400" : "bg-amber-500/25 text-amber-400"
            }`}>
              <Sparkles className="h-7 w-7 animate-pulse" />
            </div>
            
            <div className="text-center space-y-1.5">
              <h4 className="text-lg font-black text-white">{activeNotification.message}</h4>
              <p className="text-xs text-slate-400">
                Kategori <strong>{activeNotification.category}</strong> telah mencapai batas pengawasan anggaran Anda.
              </p>
            </div>

            <div className="bg-slate-950/60 p-4 rounded-2xl border border-white/5 space-y-2">
              <div className="flex justify-between text-xs text-slate-400">
                <span>Terpakai Bulan Ini:</span>
                <span className="font-bold text-white">{formatRupiah(activeNotification.spent)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-400">
                <span>Batas Budget (Limit):</span>
                <span className="font-bold text-slate-300">{formatRupiah(activeNotification.limit)}</span>
              </div>
              <div className="relative w-full h-2.5 bg-slate-850 rounded-full overflow-hidden mt-1">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${
                    activeNotification.type === "danger" ? "bg-rose-500" : "bg-amber-500"
                  }`}
                  style={{ width: `${Math.min(100, (activeNotification.spent / activeNotification.limit) * 100)}%` }}
                />
              </div>
              <div className="text-[10px] text-right font-semibold text-slate-500">
                {Math.round((activeNotification.spent / activeNotification.limit) * 100)}% Terpakai
              </div>
            </div>

            <button
              onClick={() => setActiveNotification(null)}
              className="w-full py-3 bg-white hover:bg-slate-100 text-slate-950 font-black rounded-2xl text-xs tracking-wide transition active:scale-95 cursor-pointer"
            >
              Saya Mengerti, Terima Kasih
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

