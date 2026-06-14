import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Initialize Gemini AI client
  const apiKey = process.env.GEMINI_API_KEY;
  const ai = apiKey ? new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  }) : null;

  // Endpoint to parse user's financial natural language input
  app.post("/api/gemini/parse", async (req, res) => {
    try {
      const { message, chatHistory } = req.body;
      if (!message) {
        return res.status(400).json({ error: "Pesan tidak boleh kosong." });
      }

      if (!ai) {
        // Fallback info when Gemini secret is not loaded
        return res.json({
          isTransaction: true,
          type: "pengeluaran",
          amount: 5000,
          category: "Makanan/Minuman",
          notes: "Makan bakso (Demo)",
          reply: "⚠️ GEMINI_API_KEY belum dikonfigurasi di panel Secrets. Ini adalah data simulasi parser: Pengeluaran 'Makanan/Minuman' senilai Rp 5.000 untuk 'Makan bakso'."
        });
      }

      const prompt = `Anda adalah asisten keuangan pintar dan ramah bernama 'Fajar Fam$$$'.
Analisis teks percakapan keuangan berikut dari pengguna dan ekstrak informasinya ke dalam format JSON.

Pilihan tipe transaksi yang valid (pilih salah satu secara ketat):
- 'pemasukan' (Uang masuk/pendapatan)
- 'pengeluaran' (Uang keluar/belanja)

Kategori yang valid:
- Untuk 'pemasukan': 'Gaji', 'Hadiah', 'Hibah', 'Lainnya'
- Untuk 'pengeluaran': 'Makanan/Minuman', 'Belanja', 'Utilitas', 'Pendidikan', 'Lainnya'

Gunakan aturan bahasa gaul Indonesia / singkatan mata uang:
- 5rb / 5k = 5000
- 10k / 10 rbu = 10000
- 1jt / 1juta = 1000000
- 150 ribu = 150000

Konteks saat ini:
Riwayat Chat Sebelumnya: ${JSON.stringify(chatHistory || [])}
Teks Input Pengguna Terbaru: "${message}"

Hasilkan output JSON yang menyatakan apakah ini transaksi yang valid, informasi detail transaksi, serta balasan singkat ramah berciri khas Indonesia (konfirmasi apa yang dideteksi, nominal, kategori, dan tanyakan apakah ingin langsung dicatat).`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isTransaction: {
                type: Type.BOOLEAN,
                description: "True jika pesan berupa atau bermaksud merekam/memperbarui data transaksi pemasukan atau pengeluaran"
              },
              type: {
                type: Type.STRING,
                description: "Harus berupa 'pemasukan' atau 'pengeluaran' jika isTransaction adalah true. Isi kosong jika bukan transaksi"
              },
              amount: {
                type: Type.NUMBER,
                description: "Jumlah/Nominal transaksi dalam Rupiah (e.g. 5000 untuk 5rb atau 50000 untuk 50k). Set ke 0 jika tidak ada nominal terdeteksi"
              },
              category: {
                type: Type.STRING,
                description: "Mencocokkan daftar kategori di atas. Gunakan 'Lainnya' jika tidak terlalu yakin."
              },
              notes: {
                type: Type.STRING,
                description: "Catatan deskripsi singkat transaksi pengeluaran atau pemasukan tersebut. Contoh: 'Bakso', 'Gaji bulanan', dsb."
              },
              reply: {
                type: Type.STRING,
                description: "Pesan respons chatbot Fajar Fam$$$ dalam bahasa Indonesia yang ramah, sopan, dan mengkonfirmasi catatan yang terdeteksi secara mendetail."
              }
            },
            required: ["isTransaction", "type", "amount", "category", "notes", "reply"]
          }
        }
      });

      const rawText = response.text || "{}";
      const parsedData = JSON.parse(rawText.trim());
      res.json(parsedData);
    } catch (error: any) {
      console.error("Gemini parser error:", error);
      res.status(500).json({ error: "Gagal memproses AI: " + error.message });
    }
  });

  // Setup Vite Dev Server / Static Assets
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server Fajar Fam$$$ berjalan di http://0.0.0.0:${PORT}`);
  });
}

startServer();
