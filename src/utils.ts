export function triggerHaptic(duration = 12): void {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(duration);
    } catch (err) {
      // Silently ignore browser context block
    }
  }
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateIndo(dateStr: string): string {
  try {
    const months = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    const [year, month, day] = dateStr.split("-");
    if (!year || !month || !day) return dateStr;
    const monthName = months[parseInt(month, 10) - 1] || month;
    return `${parseInt(day, 10)} ${monthName} ${year}`;
  } catch (e) {
    return dateStr;
  }
}

export function getMonthYearLabel(dateStr: string): string {
  try {
    const months = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    const [, month] = dateStr.split("-");
    const monthIndex = parseInt(month, 10) - 1;
    return months[monthIndex] || "Semua Bulan";
  } catch (e) {
    return "Lainnya";
  }
}

export function formatDateLong(date: Date): string {
  const months = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

export const APPS_SCRIPT_TEMPLATE = `// == GOOGLE APPS SCRIPT TEMPLATE UNTUK FAJAR FAM$$$ ==
// Cara pasang:
// 1. Buka Google Sheets Anda.
// 2. Klik Ekstensi -> Apps Script.
// 3. Hapus kode bawaan dan tempel kode ini.
// 4. Klik simpan (ikon disket).
// 5. Klik 'Terapkan' (Deploy) -> 'Penerapan baru' (New deployment).
// 6. Pilih jenis: 'Aplikasi web' (Web app).
// 7. Deskripsi: Fajar Fam Webhook.
// 8. Jalankan sebagai: 'Saya' (Me).
// 9. Siapa yang memiliki akses: 'Siapa saja' (Anyone).
// 10. Klik Terapkan, beri izin akses, lalu salin URL Aplikasi Web yang diberikan dan tempel ke Setelan Webapp Anda.

function doPost(e) {
  try {
    var rawData = e.postData.contents;
    var data = JSON.parse(rawData);
    var transactions = data.transactions;
    
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    
    // Jika sheet kosong, buat header bar
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(["ID Transaksi", "Tanggal", "Tipe", "Kategori", "Nominal", "Catatan"]);
      sheet.getRange(1, 1, 1, 6).setFontWeight("bold").setBackground("#e2e8f0");
    }
    
    // Clear data lama atau append saja. Kita akan overwrite/append.
    // Di anjuran ini kita hapus data di sheet kecuali header dan tulis ulang semua transaksi terbaru dari webapp agar sinkron penuh,
    // ATAU kita periksa ID transaksi yang belum ada dan lakukan append.
    // Metode termudah dan paling sinkron adalah membersihkan baris data lama lalu menulis ulang semua data transaksi yang aktif di webapp.
    
    if (sheet.getLastRow() > 1) {
      sheet.deleteRows(2, sheet.getLastRow() - 1);
    }
    
    for (var i = 0; i < transactions.length; i++) {
      var tx = transactions[i];
      sheet.appendRow([
        tx.id,
        tx.date,
        tx.type === "pemasukan" ? "Pemasukan (+)" : "Pengeluaran (-)",
        tx.category,
        tx.amount,
        tx.notes
      ]);
    }
    
    return ContentService.createTextOutput(JSON.stringify({ 
      success: true, 
      message: "Berhasil menyinkronkan " + transactions.length + " transaksi!" 
    })).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ 
      success: false, 
      error: error.toString() 
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return HtmlService.createHtmlOutput("<h3>Webhook Fajar Fam$$$ aktif! Silakan lakukan integrasi POST dari aplikasi Fajar Fam$$$.</h3>");
}
`;
