const PAIRING_PATH = /\/pair\/([A-Za-z0-9_-]{1,64})\/?$/
const BARE_CODE = /^[A-Za-z0-9_-]{4,64}$/

/**
 * Mengambil kode pairing dari hasil pindai QR: tautan `/pair/KODE` atau kode polos.
 * Hanya kodenya yang dipakai, domain pada tautan diabaikan agar QR dari luar tidak bisa mengalihkan pengguna.
 */
export const pairingCodeFromScan = (text: string): string | null => {
  const value = text.trim()
  try {
    const match = new URL(value).pathname.match(PAIRING_PATH)
    if (match) return match[1] ?? null
  } catch {
    /** Bukan URL, lanjut dicek sebagai kode polos. */
  }
  return BARE_CODE.test(value) ? value : null
}
