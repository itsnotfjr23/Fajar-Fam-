import { useState, FormEvent } from "react";
import { Check, Layers, ShieldCheck, HelpCircle, Smartphone, Download, Info } from "lucide-react";
import { AppSettings, Transaction } from "../types";

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  transactions: Transaction[];
  isInstallable?: boolean;
  onInstallPWA?: () => void;
}

export default function SettingsView({
  settings,
  onUpdateSettings,
  transactions,
  isInstallable = false,
  onInstallPWA,
}: SettingsViewProps) {
  // States
  const [googleClientId, setGoogleClientId] = useState(
    settings.googleClientId || (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID || ""
  );

  // Category budget temporary states
  const [foodLimit, setFoodLimit] = useState(settings.budgets["Makanan/Minuman"]?.toString() || "");
  const [shopLimit, setShopLimit] = useState(settings.budgets["Belanja"]?.toString() || "");
  const [utilsLimit, setUtilsLimit] = useState(settings.budgets["Utilitas"]?.toString() || "");
  const [eduLimit, setEduLimit] = useState(settings.budgets["Pendidikan"]?.toString() || "");
  const [otherLimit, setOtherLimit] = useState(settings.budgets["Lainnya"]?.toString() || "");

  const [isSavedNotify, setIsSavedNotify] = useState(false);

  const handleSaveBudget = (e: FormEvent) => {
    e.preventDefault();
    const updatedBudgets = {
      "Makanan/Minuman": parseFloat(foodLimit) || 0,
      "Belanja": parseFloat(shopLimit) || 0,
      "Utilitas": parseFloat(utilsLimit) || 0,
      "Pendidikan": parseFloat(eduLimit) || 0,
      "Lainnya": parseFloat(otherLimit) || 0,
    };

    onUpdateSettings({
      budgets: updatedBudgets,
    });

    setIsSavedNotify(true);
    setTimeout(() => setIsSavedNotify(false), 2000);
  };

  const handleConnectGoogle = (e: FormEvent) => {
    e.preventDefault();
    if (!googleClientId.trim()) {
      alert("Masukkan Google OAuth Client ID Anda terlebih dahulu.");
      return;
    }

    onUpdateSettings({
      googleClientId: googleClientId.trim(),
    });

    const redirectUri = `${window.location.origin}/oauth-sheets-callback`;
    const scope = "openid email profile";
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` + new URLSearchParams({
      client_id: googleClientId.trim(),
      redirect_uri: redirectUri,
      response_type: "token",
      scope: scope,
      prompt: "consent"
    }).toString();

    const authWindow = window.open(authUrl, "oauth_popup", "width=600,height=750");
    if (!authWindow) {
      alert("Popup diblokir browser! Izinkan popup untuk situs ini agar Google Login dapat dibuka.");
    }
  };

  const handleDisconnect = () => {
    if (confirm("Apakah Anda yakin ingin logout dari akun Google?")) {
      onUpdateSettings({
        googleProfile: undefined,
      });
      localStorage.removeItem("fajar_google_access_token");
      alert("Anda telah berhasil logout dari akun Google.");
    }
  };

  const redirectUrlWithLocation = `${window.location.origin}/oauth-sheets-callback`;

  return (
    <div className="space-y-6 pb-28">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-black text-white tracking-tight">Setelan & Integrasi</h2>
        <p className="text-xs text-slate-400 font-medium font-sans">Atur batasan anggaran/budget bulanan dan hubungkan login Gmail Anda.</p>
      </div>

      {isSavedNotify && (
        <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 p-3.5 rounded-2xl text-xs font-bold font-sans">
          <Check className="h-4 w-4" /> Anggaran Batas Anggaran (Limit Budget) Berhasil Diperbarui!
        </div>
      )}

      {/* Grid: Layout container */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Budget Limits Setters */}
        <div className="space-y-6 block">
          <div className="bg-white/5 border border-white/10 backdrop-blur-md rounded-3xl p-6 shadow-xl">
            <h3 className="font-bold text-base text-white flex items-center gap-2 mb-1.5">
              <Layers className="h-5 w-5 text-indigo-400" />
              Sistem Anggaran (Budget Limit)
            </h3>
            <p className="text-xs text-slate-400 mb-5">Atur batas pengeluaran maksimal per kategori setiap bulan untuk memicu notifikasi peringatan pintar.</p>

            <form onSubmit={handleSaveBudget} className="space-y-4">
              <div className="space-y-3">
                
                {/* Makanan/Minuman */}
                <div className="flex items-center justify-between gap-4">
                  <label className="text-xs font-semibold text-slate-200 w-32 font-sans">Makanan/Minuman</label>
                  <div className="flex-1 relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-xs text-slate-500 font-bold">Rp</span>
                    <input
                      id="budget-food"
                      type="number"
                      value={foodLimit}
                      onChange={(e) => setFoodLimit(e.target.value)}
                      placeholder="Tidak ada"
                      className="w-full bg-slate-900 border border-white/5 rounded-xl py-2 pl-9 pr-3 text-xs text-white placeholder-slate-650 focus:outline-none focus:border-indigo-400 focus:bg-slate-950 font-bold"
                    />
                  </div>
                </div>

                {/* Belanja */}
                <div className="flex items-center justify-between gap-4">
                  <label className="text-xs font-semibold text-slate-200 w-32 font-sans">Belanja</label>
                  <div className="flex-1 relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-xs text-slate-500 font-bold">Rp</span>
                    <input
                      id="budget-shop"
                      type="number"
                      value={shopLimit}
                      onChange={(e) => setShopLimit(e.target.value)}
                      placeholder="Tidak ada"
                      className="w-full bg-slate-900 border border-white/5 rounded-xl py-2 pl-9 pr-3 text-xs text-white placeholder-slate-650 focus:outline-none focus:border-indigo-400 focus:bg-slate-950 font-bold"
                    />
                  </div>
                </div>

                {/* Utilitas */}
                <div className="flex items-center justify-between gap-4">
                  <label className="text-xs font-semibold text-slate-200 w-32 font-sans">Utilitas (Listrik/Wifi)</label>
                  <div className="flex-1 relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-xs text-slate-500 font-bold">Rp</span>
                    <input
                      id="budget-utils"
                      type="number"
                      value={utilsLimit}
                      onChange={(e) => setUtilsLimit(e.target.value)}
                      placeholder="Tidak ada"
                      className="w-full bg-slate-900 border border-white/5 rounded-xl py-2 pl-9 pr-3 text-xs text-white placeholder-slate-650 focus:outline-none focus:border-indigo-400 focus:bg-slate-950 font-bold"
                    />
                  </div>
                </div>

                {/* Pendidikan */}
                <div className="flex items-center justify-between gap-4">
                  <label className="text-xs font-semibold text-slate-200 w-32 font-sans">Pendidikan</label>
                  <div className="flex-1 relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-xs text-slate-500 font-bold">Rp</span>
                    <input
                      id="budget-education"
                      type="number"
                      value={eduLimit}
                      onChange={(e) => setEduLimit(e.target.value)}
                      placeholder="Tidak ada"
                      className="w-full bg-slate-950 border border-white/5 rounded-xl py-2 pl-9 pr-3 text-xs text-white placeholder-slate-650 focus:outline-none focus:border-indigo-400 focus:bg-slate-950 font-bold"
                    />
                  </div>
                </div>

                {/* Lainnya */}
                <div className="flex items-center justify-between gap-4">
                  <label className="text-xs font-semibold text-slate-200 w-32 font-sans">Lainnya</label>
                  <div className="flex-1 relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-xs text-slate-500 font-bold">Rp</span>
                    <input
                      id="budget-others"
                      type="number"
                      value={otherLimit}
                      onChange={(e) => setOtherLimit(e.target.value)}
                      placeholder="Tidak ada"
                      className="w-full bg-slate-900 border border-white/5 rounded-xl py-2 pl-9 pr-3 text-xs text-white placeholder-slate-650 focus:outline-none focus:border-indigo-400 focus:bg-slate-950 font-bold"
                    />
                  </div>
                </div>

              </div>

              <button
                id="save-budget-btn"
                type="submit"
                className="w-full py-2.5 bg-white/10 hover:bg-white/15 text-white rounded-xl text-xs font-bold transition border border-white/10 cursor-pointer"
              >
                Simpan Target Limit Anggaran
              </button>
            </form>
          </div>

          {/* Android PWA Installation Block */}
          <div className="bg-gradient-to-br from-emerald-950/30 to-slate-900/60 border border-emerald-500/15 rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-extrabold text-sm text-white flex items-center gap-2">
                  <Smartphone className="h-5 w-5 text-emerald-400" />
                  Mode Aplikasi Android (PWA)
                </h3>
                <p className="text-[11px] text-slate-400 mt-1 font-medium leading-relaxed font-sans">
                  Sistem Fajar Fam$$$ kini terdaftar sebagai Progressive Web App. Pasang langsung ke beranda HP Android Anda sebagai aplikasi mandiri yang super kencang!
                </p>
              </div>
              <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider font-sans shrink-0">
                Android Ready
              </span>
            </div>

            {/* Install trigger state or default manual instructions */}
            {isInstallable ? (
              <div className="bg-slate-950/65 border border-emerald-500/15 p-4 rounded-2xl space-y-3">
                <p className="text-[11px] text-emerald-300 font-semibold leading-relaxed font-sans flex items-center gap-1">
                  <Check className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>Koneksi HP terdeteksi mendukung pemasangan instan! Klik tombol di bawah untuk memasang langsung ke ponsel Android Anda.</span>
                </p>
                <button
                  type="button"
                  onClick={onInstallPWA}
                  className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-black tracking-wide transition shadow-lg shadow-emerald-500/10 flex items-center justify-center gap-2 cursor-pointer border border-emerald-400/25 active:scale-97"
                >
                  <Download className="h-4 w-4" />
                  Pasang Aplikasi di Android (Instan)
                </button>
              </div>
            ) : (
              <div className="bg-slate-950/50 border border-white/5 p-4 rounded-2xl space-y-3 text-left">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-emerald-400 uppercase tracking-wider font-sans">
                  <Info className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>Petunjuk Pemasangan di HP Android</span>
                </div>
                <ol className="text-[11px] text-slate-400 space-y-2 list-decimal pl-4.5 font-sans leading-relaxed">
                  <li>Buka aplikasi ini menggunakan browser <strong>Google Chrome</strong> di HP Android Anda.</li>
                  <li>Tap tombol menu titik tiga (<strong className="text-white">⋮</strong>) di sudut kanan atas Chrome.</li>
                  <li>Pilih opsi <strong className="text-white">"Tambahkan ke Layar Utama"</strong> atau <strong className="text-white">"Instal Aplikasi"</strong>.</li>
                  <li>Selesai! Ikon <strong>Fajar Fam$$$</strong> akan langsung muncul di halaman beranda HP Anda dengan interface fullscreen super mulus seperti native APK.</li>
                </ol>
              </div>
            )}

            <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-[10px] text-slate-400 font-medium font-sans pt-1 border-t border-white/5">
              <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Bebas Biaya & No-Billing</span>
              <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> 100% Ringan Tanpa Iklan</span>
              <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Haptic Vibrations Aktif</span>
            </div>
          </div>
        </div>

        {/* Google / Gmail Authentication Integration */}
        <div className="bg-white/5 border border-white/10 backdrop-blur-md rounded-3xl p-6 shadow-xl space-y-5">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-indigo-400" />
                Login Akun Google (Gmail)
              </h3>
              <p className="text-xs text-slate-400 font-medium tracking-wide font-sans">
                Hubungkan asisten keuangan dengan profil Gmail Anda untuk personalisasi masuk yang aman.
              </p>
            </div>
            
            {/* Login status pill */}
            <span className={`inline-flex items-center gap-1.2 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
              settings.googleProfile 
                ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400"
                : "bg-slate-500/10 border border-white/10 text-slate-400"
            }`}>
              <span className={`h-1.5 w-1.5 rounded-full ${settings.googleProfile ? "bg-emerald-400 animate-pulse" : "bg-slate-500"}`} />
              {settings.googleProfile ? "Aktif" : "Belum Login"}
            </span>
          </div>

          {settings.googleProfile ? (
            /* LOGGED IN USER STATE */
            <div className="space-y-4">
              <div className="bg-slate-900/60 border border-white/5 p-4.5 rounded-2xl flex items-center gap-4">
                {settings.googleProfile.picture ? (
                  <img 
                    src={settings.googleProfile.picture} 
                    alt={settings.googleProfile.name} 
                    className="w-14 h-14 rounded-full border border-white/10 shadow-lg cursor-default"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center text-lg font-black shadow-lg">
                    {settings.googleProfile.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="space-y-0.5 text-left flex-1 min-w-0">
                  <h4 className="text-sm font-black text-white truncate">{settings.googleProfile.name}</h4>
                  <p className="text-xs text-slate-400 leading-none truncate font-semibold font-sans">{settings.googleProfile.email}</p>
                  <p className="text-[10px] text-emerald-400 font-bold tracking-tight inline-flex items-center gap-1 mt-2.5 font-sans">
                    <Check className="h-3 w-3" /> Akun Google Terhubung
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDisconnect}
                className="w-full py-3 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 text-rose-400 rounded-xl text-xs font-black tracking-wide transition cursor-pointer"
              >
                Logout / Putuskan Akun Google
              </button>
            </div>
          ) : (
            /* NOT LOGGED IN STATE */
            <div className="space-y-4">
              <form onSubmit={handleConnectGoogle} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-350 mb-1.5 uppercase tracking-wide font-sans">Google OAuth Client ID</label>
                  <input
                    id="google-client-id-input"
                    type="text"
                    required
                    value={googleClientId}
                    onChange={(e) => setGoogleClientId(e.target.value)}
                    placeholder="Masukkan Google OAuth Client ID Anda"
                    className="w-full bg-slate-900 border border-white/5 rounded-xl py-3 px-3.5 text-xs text-white placeholder-slate-650 focus:outline-none focus:border-indigo-400 font-mono"
                  />
                </div>

                <button
                  id="connect-gmail-btn"
                  type="submit"
                  className="w-full py-3 bg-indigo-500 hover:bg-indigo-600 active:scale-95 text-white rounded-xl text-xs font-black tracking-wide transition cursor-pointer flex items-center justify-center gap-2 shadow-lg"
                >
                  <span>Login Dengan Google / Gmail</span>
                </button>
              </form>

              {/* Secure Setup Guide container */}
              <div className="bg-slate-950/50 p-4.5 rounded-2xl border border-white/5 space-y-3.5">
                <div className="flex items-center gap-1.5">
                  <HelpCircle className="h-4 w-4 text-indigo-400" />
                  <h4 className="text-[11px] font-black text-indigo-400 uppercase tracking-widest leading-none font-sans">
                    Panduan Membuat Client ID (2 Menit)
                  </h4>
                </div>
                <ol className="text-[10.5px] text-slate-400 space-y-1.5 list-decimal pl-4 leading-relaxed font-sans">
                  <li>Buka <a href="https://console.cloud.google.com" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">Google Cloud Console</a>.</li>
                  <li>Buka menu <strong>APIs & Services</strong> &gt; <strong>Credentials</strong>.</li>
                  <li>Klik <strong>+ Create Credentials</strong> &gt; pilih <strong>OAuth client ID</strong>.</li>
                  <li>Pastikan memilih tipe aplikasi: <strong>Web application</strong> (Jangan pilih Desktop, iOS, dll).</li>
                  <li>Di bagian <strong>Authorized JavaScript origins</strong>, tambahkan URL:<br/>
                    <code className="bg-slate-900 text-slate-200 py-0.5 px-2 rounded block mt-0.5 font-mono select-all text-left truncate">{window.location.origin}</code>
                  </li>
                  <li>Di bagian <strong>Authorized redirect URIs</strong>, tambahkan URL:<br/>
                    <code className="bg-slate-900 text-slate-200 py-0.5 px-2 rounded block mt-0.5 font-mono select-all text-left truncate">{redirectUrlWithLocation}</code>
                  </li>
                  <li>Klik <strong>Create</strong>, lalu salin Client ID yang diberikan & tempel pada form input di atas. Selesai!</li>
                </ol>

                {/* Free No-Billing guide */}
                <div className="pt-2 border-t border-white/5 space-y-1.5">
                  <h5 className="text-[10px] font-bold text-emerald-400 uppercase tracking-wide leading-none font-sans flex items-center gap-1">
                    <span>🌟 Rahasia 100% Gratis Tanpa Billing & Tanpa Verifikasi</span>
                  </h5>
                  <p className="text-[10px] text-slate-405 leading-relaxed font-sans">
                    Agar Anda bisa menggunakan dan membagikan webapp ini secara <strong>gratis permanen tanpa memasukkan kartu kredit (Billing)</strong>:
                  </p>
                  <ul className="text-[10px] text-slate-400 space-y-1.5 list-disc pl-4 font-sans">
                    <li><strong>Biarkan Status "Testing":</strong> Di halaman <i>OAuth Consent Screen</i>, biarkan status publishing tetap <strong className="text-white">Testing</strong> (Jangan klik tombol "Publish App"). Ini membuat aplikasi bebas uji coba selamanya tanpa perlu verifikasi rumit.</li>
                    <li><strong>Tambahkan Email Pengguna:</strong> Pada bagian <strong className="text-white">Test Users</strong> (Pengguna Penguji), klik tombol <strong>+ ADD USERS</strong> lalu masukkan email Anda (<code className="bg-slate-900 text-slate-300 font-mono px-1 rounded">FajarBorneo13@gmail.com</code>) serta email keluarga yang ingin diberikan akses (Maksimal 100 email).</li>
                    <li>Dengan cara ini, Google mengizinkan login penuh secara aman tanpa biaya apa pun!</li>
                  </ul>
                </div>

                {/* Troubleshooting section */}
                <div className="pt-2 border-t border-white/5 space-y-1.5">
                  <h5 className="text-[10px] font-bold text-rose-400 uppercase tracking-wide leading-none font-sans">
                    ⚠️ Mengatasi Error 401 (flowName=GeneralOAuthFlow)
                  </h5>
                  <p className="text-[10px] text-slate-450 leading-relaxed font-sans">
                    Jika Anda melihat <strong>Error 401 / 400</strong> saat popup dibuka, periksa 3 hal berikut di Google Console:
                  </p>
                  <ul className="text-[10px] text-slate-450 space-y-1 list-disc pl-4 font-sans">
                    <li><strong>Tipe Client ID Salah:</strong> Pastikan tipe aplikasi dipilih sebagai <strong className="text-white">Web application</strong> (bukan Desktop App/iOS/Android).</li>
                    <li><strong>Typo Client ID:</strong> Pastikan seluruh baris Client ID tersalin sempurna (biasanya berakhiran <code className="bg-slate-900 text-slate-300 font-mono">.apps.googleusercontent.com</code>) tanpa spasi kosong di awal/akhir.</li>
                    <li><strong>Redirect URI Belum Disimpan:</strong> Klik tombol <strong className="text-white">SAVE</strong> di bagian paling bawah halaman Google Cloud Console setelah menambahkan Authorized redirect URIs agar konfigurasinya aktif.</li>
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
