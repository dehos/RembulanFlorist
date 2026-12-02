import { useCallback, useEffect, useMemo, useState } from "react"
import { FileText, Pencil, Trash2 } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { hariIni, rp, tglId } from "@/lib/utils"
import type { Customer, SaleItem, SaleRingkas } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { MonthPicker } from "@/components/ui/date-picker"
import NotaDialog from "@/components/Nota"
import Konfirmasi from "@/components/Konfirmasi"

export default function Riwayat({ onToast, onUbah }: { onToast: (m: string) => void; onUbah: (id: number) => void }) {
  const [bulan, setBulan] = useState(hariIni().slice(0, 7))
  const [sales, setSales] = useState<SaleRingkas[]>([])
  const [items, setItems] = useState<Record<number, SaleItem[]>>({})
  const [cust, setCust] = useState<Record<number, Customer>>({})
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState("")
  const [rekap, setRekap] = useState(false)
  const [harian, setHarian] = useState(false)
  const [notaId, setNotaId] = useState<number | null>(null)
  const [hapusId, setHapusId] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)

  const muat = useCallback(async () => {
    setErr("")
    const [y, m] = bulan.split("-").map(Number)
    const a = `${y}-${String(m).padStart(2, "0")}-01`
    const n = new Date(y, m, 1)
    const b = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-01`
    const s = await supabase.from("fl_sales_ringkas").select("*").gte("tanggal", a).lt("tanggal", b)
      .order("tanggal", { ascending: false }).order("id", { ascending: false })
    if (s.error) { setErr(s.error.message); setLoading(false); return }
    const rows = (s.data as SaleRingkas[]) || []
    const ids = rows.map((r) => r.id)
    const [it, c] = await Promise.all([
      ids.length ? supabase.from("fl_sale_items").select("*").in("sale_id", ids).order("id") : Promise.resolve({ data: [] as any[] }),
      supabase.from("fl_customers").select("*"),
    ])
    const grup: Record<number, SaleItem[]> = {}
    ;((it.data as SaleItem[]) || []).forEach((i) => (grup[i.sale_id] = [...(grup[i.sale_id] || []), i]))
    setSales(rows)
    setItems(grup)
    setCust(Object.fromEntries(((c.data as Customer[]) || []).map((x) => [x.id, x])))
    setLoading(false)
  }, [bulan])

  useEffect(() => { setLoading(true); muat() }, [muat])

  const ringkas = useMemo(() => {
    const per: Record<string, number> = {}
    Object.values(items).flat().forEach((i) => (per[i.nama] = (per[i.nama] || 0) + i.qty))
    const hari: Record<string, { n: number; total: number }> = {}
    sales.forEach((r) => {
      const h = hari[r.tanggal] || { n: 0, total: 0 }
      hari[r.tanggal] = { n: h.n + 1, total: h.total + Number(r.total) }
    })
    return {
      hari: Object.entries(hari).sort((p, q) => (p[0] < q[0] ? 1 : -1)),
      omzet: sales.reduce((x, r) => x + Number(r.total), 0),
      belum: sales.reduce((x, r) => x + Number(r.sisa), 0),
      produk: Object.entries(per).sort((p, q) => q[1] - p[1]),
    }
  }, [sales, items])

  async function tandaiLunas(s: SaleRingkas) {
    const { error } = await supabase.from("fl_payments").insert({
      sale_id: s.id, tanggal: hariIni(), jumlah: Number(s.sisa), metode: "tunai", jenis: "pelunasan",
    })
    if (error) return setErr(error.message)
    onToast("Ditandai lunas")
    muat()
  }

  async function hapus() {
    if (!hapusId) return
    setBusy(true)
    const { error } = await supabase.rpc("fl_hapus_penjualan", { p_id: hapusId })
    setBusy(false)
    setHapusId(null)
    if (error) return setErr(error.message)
    onToast("Penjualan dihapus")
    muat()
  }

  return (
    <div className="grid grid-cols-1 gap-3">
      <MonthPicker value={bulan} onChange={setBulan} />

      <div className="grid grid-cols-2 gap-2">
        <Card><CardContent className="pt-4">
          <div className="text-xs text-muted-foreground">Omzet ({sales.length} transaksi)</div>
          <div className="truncate text-lg font-bold">{rp(ringkas.omzet)}</div>
        </CardContent></Card>
        <Card><CardContent className="pt-4">
          <div className="text-xs text-muted-foreground">Belum dibayar</div>
          <div className={"truncate text-lg font-bold " + (ringkas.belum > 0 ? "text-destructive" : "")}>{rp(ringkas.belum)}</div>
        </CardContent></Card>
      </div>

      {bulan === hariIni().slice(0, 7) && (
        <Card><CardContent className="flex items-center justify-between gap-2 pt-4">
          <div>
            <div className="text-xs text-muted-foreground">Hari ini ({ringkas.hari.find((h) => h[0] === hariIni())?.[1].n || 0} transaksi)</div>
            <div className="truncate text-lg font-bold">{rp(ringkas.hari.find((h) => h[0] === hariIni())?.[1].total || 0)}</div>
          </div>
        </CardContent></Card>
      )}

      {ringkas.hari.length > 0 && (
        <Card>
          <CardContent className="grid grid-cols-1 gap-1 pt-4 text-sm">
            <button type="button" onClick={() => setHarian((r) => !r)} className="flex items-center justify-between text-left font-semibold">
              <span>Rekap harian</span>
              <span className="text-xs font-normal text-primary">{harian ? "Sembunyikan" : "Lihat"}</span>
            </button>
            {harian && ringkas.hari.map(([t, h]) => (
              <div key={t} className="flex justify-between gap-2">
                <span className="min-w-0">{tglId(t)} <span className="text-xs text-muted-foreground">({h.n})</span></span>
                <span className="shrink-0 whitespace-nowrap font-semibold">{rp(h.total)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {ringkas.produk.length > 0 && (
        <Card>
          <CardContent className="grid grid-cols-1 gap-1 pt-4 text-sm">
            <button type="button" onClick={() => setRekap((r) => !r)} className="flex items-center justify-between text-left font-semibold">
              <span>Rekap terjual</span>
              <span className="text-xs font-normal text-primary">{rekap ? "Sembunyikan" : "Lihat"}</span>
            </button>
            {rekap && ringkas.produk.map(([n, q]) => (
              <div key={n} className="flex justify-between gap-2"><span className="min-w-0">{n}</span><span className="shrink-0 font-semibold">{q}</span></div>
            ))}
          </CardContent>
        </Card>
      )}

      {err && <p className="text-sm text-destructive">{err}</p>}
      {loading ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Memuat...</p>
      ) : sales.length === 0 ? (
        <Card><CardContent className="py-6 text-center text-sm text-muted-foreground">Belum ada penjualan bulan ini.</CardContent></Card>
      ) : (
        sales.map((s) => (
          <Card key={s.id}>
            <CardContent className="grid grid-cols-1 gap-2 pt-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate font-semibold">{(s.customer_id && cust[s.customer_id]?.nama) || "Tanpa nama"}</div>
                  <div className="text-xs text-muted-foreground">{s.no_nota} · {tglId(s.tanggal)}</div>
                </div>
                {Number(s.sisa) > 0 ? <Badge variant="warning">Belum lunas</Badge> : <Badge variant="success">Lunas</Badge>}
              </div>
              <ul className="grid grid-cols-1 gap-0.5 text-sm">
                {(items[s.id] || []).map((i) => (
                  <li key={i.id} className="flex justify-between gap-2"><span className="min-w-0">{i.nama} × {i.qty}</span><span className="shrink-0 whitespace-nowrap">{rp(i.qty * i.harga)}</span></li>
                ))}
              </ul>
              {s.catatan && <div className="text-xs text-muted-foreground">Catatan: {s.catatan}</div>}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="whitespace-nowrap font-bold">{rp(s.total)}</div>
                <div className="flex shrink-0 gap-1">
                  {Number(s.sisa) > 0 && <Button size="sm" onClick={() => tandaiLunas(s)}>Lunas</Button>}
                  <Button size="sm" variant="outline" onClick={() => setNotaId(s.id)}><FileText /> Nota</Button>
                  <Button size="icon" variant="ghost" onClick={() => onUbah(s.id)} aria-label="Ubah"><Pencil /></Button>
                  <Button size="icon" variant="ghost" onClick={() => setHapusId(s.id)} aria-label="Hapus"><Trash2 /></Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))
      )}

      <NotaDialog saleId={notaId} onClose={() => setNotaId(null)} />
      <Konfirmasi
        open={!!hapusId}
        judul="Hapus penjualan ini?"
        deskripsi="Data penjualan ini akan dihapus dan tidak bisa dikembalikan."
        busy={busy}
        onOk={hapus}
        onClose={() => setHapusId(null)}
      />
    </div>
  )
}
