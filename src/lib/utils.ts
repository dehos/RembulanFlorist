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
