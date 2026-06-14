import { useState, useRef, useEffect, FormEvent } from "react";
import { MessageSquare, X, Send, Check, Wallet, ArrowDownRight, ArrowUpRight, Sparkles } from "lucide-react";
import { ChatMessage, Transaction } from "../types";
import { formatRupiah } from "../utils";

interface AIDrawerChatProps {
  isOpen: boolean;
  onClose: () => void;
  onAddTransaction: (tx: Omit<Transaction, "id">) => void;
}

export default function AIDrawerChat({ isOpen, onClose, onAddTransaction }: AIDrawerChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "bot",
      text: "Halo! Saya adalah Asisten Keuangan Fajar Fam$$$. Cobalah kirim pesan seperti: \n• 'beli bensin motor 25rb'\n• 'gaji bulanan masuk 4.500.000'\n• 'bayar tagihan wifi 150k'",
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isLoading]);

  const handleSend = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText.trim() || isLoading) return;

    const userMsgText = inputText;
    setInputText("");

    const userMessage: ChatMessage = {
      id: Math.random().toString(),
      sender: "user",
      text: userMsgText,
      timestamp: new Date()
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    try {
      // Gather relevant transaction chat history context to help the API
      const chatContext = messages
        .slice(-6)
        .map((m) => ({ sender: m.sender, text: m.text }));

      const res = await fetch("/api/gemini/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMsgText,
          chatHistory: chatContext
        })
      });

      if (!res.ok) {
        throw new Error("Gagal menghubungi server parser");
      }

      const data = await res.json();

      const botMessage: ChatMessage = {
        id: Math.random().toString(),
        sender: "bot",
        text: data.reply || "Saya berhasil menganalisis pesan Anda.",
        timestamp: new Date(),
        detectedTransaction: data.isTransaction ? {
          type: data.type,
          amount: data.amount,
          category: data.category,
          notes: data.notes,
          isTransaction: data.isTransaction,
          isSaved: false
        } : undefined
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (err: any) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          id: Math.random().toString(),
          sender: "bot",
          text: "Waduh, ada kendala koneksi dengan kecerdasan Fajar AI. Silakan coba lagi sebentar ya!",
          timestamp: new Date()
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmTransaction = (msgId: string, txData: any) => {
    // Add the transaction to local storage list via prop
    onAddTransaction({
      type: txData.type,
      amount: txData.amount,
      category: txData.category,
      notes: txData.notes,
      date: new Date().toISOString().substring(0, 10) // Today's date YYYY-MM-DD
    });

    // Mark as saved in local messages list
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id === msgId && msg.detectedTransaction) {
          return {
            ...msg,
            detectedTransaction: {
              ...msg.detectedTransaction,
              isSaved: true
            }
          };
        }
        return msg;
      })
    );

    // Append successful save feedback from Bot
    setMessages((prev) => [
      ...prev,
      {
        id: Math.random().toString(),
        sender: "bot",
        text: `Sip! Transaksi ${txData.type === "pemasukan" ? "Pemasukan" : "Pengeluaran"} sebesar ${formatRupiah(txData.amount)} untuk '${txData.notes}' telah tercatat otomatis ke dalam database keuangan Anda.`,
        timestamp: new Date()
      }
    ]);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
      {/* Click outside to close */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Drawer Panel */}
      <div id="ai-chat-drawer" className="relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl transition-all duration-300 dark:bg-zinc-900 border-l border-zinc-200 dark:border-zinc-800">
        {/* Header */}
        <div className="flex items-center justify-between bg-zinc-900 p-4 text-white dark:bg-black">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-yellow-500/15 text-yellow-400">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold tracking-tight">Fajar AI Assistant</h3>
              <p className="text-xs text-yellow-400 font-medium">Asisten Pencatatan Pintar</p>
            </div>
          </div>
          <button
            id="close-ai-chat-btn"
            onClick={onClose}
            className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-zinc-50 dark:bg-zinc-950">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"}`}>
              {/* Message bubble */}
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
                  msg.sender === "user"
                    ? "bg-zinc-900 text-white rounded-br-none dark:bg-white dark:text-black font-medium"
                    : "bg-white text-zinc-800 rounded-bl-none dark:bg-zinc-800 dark:text-zinc-100 border border-zinc-200/65 dark:border-zinc-700/60"
                }`}
                style={{ whitespace: "pre-line" }}
              >
                {msg.text}

                {/* Subtext info or transaction card inside BOT message */}
                {msg.sender === "bot" && msg.detectedTransaction && (
                  <div className="mt-3 overflow-hidden rounded-xl bg-zinc-50 border border-zinc-200 dark:bg-zinc-900 dark:border-zinc-700">
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-zinc-250/20 bg-zinc-100 dark:bg-zinc-850 px-3 py-2">
                      <div className="flex items-center gap-1.5">
                        <Wallet className="h-4 w-4 text-yellow-500" />
                        <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Deteksi Transaksi</span>
                      </div>
                      <span className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        msg.detectedTransaction.type === "pemasukan"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                      }`}>
                        {msg.detectedTransaction.type === "pemasukan" ? (
                          <>
                            <ArrowUpRight className="h-3 w-3" /> Pemasukan
                          </>
                        ) : (
                          <>
                            <ArrowDownRight className="h-3 w-3" /> Pengeluaran
                          </>
                        )}
                      </span>
                    </div>

                    {/* Details content */}
                    <div className="p-3 text-xs space-y-1.5 text-zinc-600 dark:text-zinc-300">
                      <div className="flex justify-between">
                        <span>Nominal:</span>
                        <span className="font-bold text-zinc-900 dark:text-white text-sm">
                          {formatRupiah(msg.detectedTransaction.amount)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Kategori:</span>
                        <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                          {msg.detectedTransaction.category}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Deskripsi:</span>
                        <span className="italic text-zinc-800 dark:text-zinc-200">
                          "{msg.detectedTransaction.notes || "-"}"
                        </span>
                      </div>
                    </div>

                    {/* Action button */}
                    <div className="bg-zinc-100/50 dark:bg-zinc-850 p-2 border-t border-zinc-200/50 dark:border-zinc-700/50">
                      {msg.detectedTransaction.isSaved ? (
                        <div className="flex items-center justify-center gap-1 py-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                          <Check className="h-4 w-4" /> Tercatat
                        </div>
                      ) : (
                        <button
                          id={`confirm-ai-${msg.id}`}
                          onClick={() => handleConfirmTransaction(msg.id, msg.detectedTransaction)}
                          className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-black py-2 text-xs font-bold hover:opacity-90 active:scale-95 transition"
                        >
                          Catat Transaksi Ini
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
              <span className="mt-1 text-[10px] text-zinc-400 px-1">
                {msg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
          ))}

          {isLoading && (
            <div className="flex items-center gap-2 text-xs text-zinc-500 font-medium">
              <div className="flex space-x-1">
                <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-500"></span>
                <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-500 [animation-delay:0.2s]"></span>
                <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-500 [animation-delay:0.4s]"></span>
              </div>
              <span>Fajar AI sedang menganalisis insting Anda...</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Form */}
        <form onSubmit={handleSend} className="border-t border-zinc-200 bg-white p-3 dark:border-zinc-850 dark:bg-zinc-900 flex gap-2">
          <input
            id="ai-chat-input-field"
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Ketik pengeluaran / pemasukan..."
            className="flex-1 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 px-4 py-2.5 text-sm outline-none focus:border-zinc-500 dark:bg-zinc-950 dark:text-white transition"
          />
          <button
            id="send-ai-chat-btn"
            type="submit"
            disabled={!inputText.trim() || isLoading}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-black hover:opacity-90 active:scale-95 disabled:opacity-50 disabled:scale-100 transition"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
