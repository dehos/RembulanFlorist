import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const rp = (n: number | string | null | undefined) =>
  "Rp " + Number(n || 0).toLocaleString("id-ID")

export const hariIni = () =>
  new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)

export const tglId = (s?: string | null) =>
  s ? new Date(s + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "-"

// 0812... atau +62812... -> 62812...
export const nomorWa = (hp?: string | null) => {
  const d = (hp || "").replace(/\D/g, "")
  if (!d) return ""
  if (d.startsWith("0")) return "62" + d.slice(1)
  return d
}

export const num = (v: unknown) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

// Perkecil foto sebelum diunggah (sisi terpanjang maks 1000 px, JPEG) agar hemat kuota penyimpanan gratis
export async function kecilkan(file: File, maks = 1000, mutu = 0.82): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const skala = Math.min(1, maks / Math.max(bmp.width, bmp.height))
  const c = document.createElement("canvas")
  c.width = Math.round(bmp.width * skala)
  c.height = Math.round(bmp.height * skala)
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise((ok, gagal) => c.toBlob((b) => (b ? ok(b) : gagal(new Error("Gagal memproses foto"))), "image/jpeg", mutu))
}
