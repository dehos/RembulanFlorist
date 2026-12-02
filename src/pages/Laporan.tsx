import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { hariIni, rp } from "@/lib/utils"
import type { SaleRingkas } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { MonthPicker } from "@/components/ui/date-picker"

type Data = {
  omzet: number
  terbayar: number
  piutang: number
  jumlah: number
  terlaris: [string, number][]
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

      const items = ids.length ? await supabase.from("fl_sale_items").select("nama,qty").in("sale_id", ids) : { data: [] as any[] }
      const top: Record<string, number> = {}
      ;(items.data || []).forEach((i: any) => (top[i.nama] = (top[i.nama] || 0) + Number(i.qty)))

      if (batal) return
      setD({
        omzet: sales.reduce((x, r) => x + Number(r.total), 0),
        terbayar: sales.reduce((x, r) => x + Number(r.dibayar), 0),
        piutang: sales.reduce((x, r) => x + Number(r.sisa), 0),
        jumlah: sales.length,
        terlaris: Object.entries(top).sort((p, q) => q[1] - p[1]).slice(0, 5),
      })
    }
    muat()
    return () => { batal = true }
  }, [bulan])

  return (
    <div className="grid grid-cols-1 gap-3">
      <MonthPicker value={bulan} onChange={setBulan} />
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
                    <li key={n} className="flex justify-between gap-2"><span className="min-w-0">{i + 1}. {n}</span><span className="font-semibold">{q}</span></li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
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
