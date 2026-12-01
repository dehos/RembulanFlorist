import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { hariIni, rp } from "@/lib/utils"
import type { Bahan, SaleRingkas } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

type Data = {
  omzet: number
  terbayar: number
  piutang: number
  jumlah: number
  terlaris: [string, number][]
  pemakaian: [string, number, string][]
  menipis: Bahan[]
}

export default function Laporan() {
  const [bulan, setBulan] = useState(hariIni().slice(0, 7))
  const [d, setD] = useState<Data | null>(null)
  const [err, setErr] = useState("")

  useEffect(() => {
    let batal = false
    async function muat() {
      setErr("")
      const [y, m] = bulan.split("-").map(Number)
      if (!y || !m) return
      const a = `${y}-${String(m).padStart(2, "0")}-01`
      const n = new Date(y, m, 1)
      const b = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-01`

      const s = await supabase.from("fl_sales_ringkas").select("*").gte("tanggal", a).lt("tanggal", b)
      if (s.error) return !batal && setErr(s.error.message)
      const sales = (s.data as SaleRingkas[]) || []
      const ids = sales.map((x) => x.id)

      const [items, moves, bahan] = await Promise.all([
        ids.length ? supabase.from("fl_sale_items").select("nama,qty").in("sale_id", ids) : Promise.resolve({ data: [] as any[] }),
        ids.length ? supabase.from("fl_stock_moves").select("bahan_id,qty").eq("alasan", "penjualan").in("sale_id", ids) : Promise.resolve({ data: [] as any[] }),
        supabase.from("fl_bahan").select("*"),
      ])
      const bhn = ((bahan.data as Bahan[]) || [])
      const nama = Object.fromEntries(bhn.map((x) => [x.id, x]))

      const top: Record<string, number> = {}
      ;(items.data || []).forEach((i: any) => (top[i.nama] = (top[i.nama] || 0) + Number(i.qty)))
      const pakai: Record<number, number> = {}
      ;(moves.data || []).forEach((mv: any) => (pakai[mv.bahan_id] = (pakai[mv.bahan_id] || 0) - Number(mv.qty)))

      if (batal) return
      setD({
        omzet: sales.reduce((x, r) => x + Number(r.total), 0),
        terbayar: sales.reduce((x, r) => x + Number(r.dibayar), 0),
        piutang: sales.reduce((x, r) => x + Number(r.sisa), 0),
        jumlah: sales.length,
        terlaris: Object.entries(top).sort((p, q) => q[1] - p[1]).slice(0, 5),
        pemakaian: Object.entries(pakai)
          .map(([id, q]) => [nama[Number(id)]?.nama || "?", q, nama[Number(id)]?.satuan || ""] as [string, number, string])
          .sort((p, q) => q[1] - p[1]),
        menipis: bhn.filter((x) => Number(x.stok) <= Number(x.stok_min)),
      })
    }
    muat()
    return () => { batal = true }
  }, [bulan])

  return (
    <div className="grid grid-cols-1 gap-3">
      <Input type="month" value={bulan} onChange={(e) => setBulan(e.target.value)} />
      {err && <p className="text-sm text-destructive">{err}</p>}
      {!d ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Memuat...</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Omzet" value={rp(d.omzet)} />
            <Stat label="Transaksi" value={String(d.jumlah)} />
            <Stat label="Sudah dibayar" value={rp(d.terbayar)} />
            <Stat label="Piutang" value={rp(d.piutang)} warn={d.piutang > 0} />
          </div>

          <Card>
            <CardHeader><CardTitle>Produk terlaris</CardTitle></CardHeader>
            <CardContent>
              {d.terlaris.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada data.</p> : (
                <ol className="grid grid-cols-1 gap-1 text-sm">
                  {d.terlaris.map(([n, q], i) => (
                    <li key={n} className="flex justify-between"><span>{i + 1}. {n}</span><span className="font-semibold">{q}</span></li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Pemakaian bahan</CardTitle></CardHeader>
            <CardContent>
              {d.pemakaian.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada pemakaian (atur resep di tab Stok).</p> : (
                <ul className="grid grid-cols-1 gap-1 text-sm">
                  {d.pemakaian.map(([n, q, s]) => (
                    <li key={n} className="flex justify-between"><span>{n}</span><span className="font-semibold">{q} {s}</span></li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {d.menipis.length > 0 && (
            <Card>
              <CardHeader><CardTitle>Stok menipis</CardTitle></CardHeader>
              <CardContent>
                <ul className="grid grid-cols-1 gap-1 text-sm">
                  {d.menipis.map((b) => (
                    <li key={b.id} className="flex justify-between"><span>{b.nama}</span><span className="font-semibold text-destructive">{Number(b.stok)} {b.satuan}</span></li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  )
}

function Stat({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <Card>
      <CardContent className="pt-4">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className={"text-lg font-bold " + (warn ? "text-destructive" : "")}>{value}</div>
      </CardContent>
    </Card>
  )
}
