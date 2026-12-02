import { useCallback, useEffect, useMemo, useState } from "react"
import { FileText, Trash2 } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { hariIni, num, rp, tglId } from "@/lib/utils"
import { statusBayar, type Customer, type Payment, type SaleItem, type SaleRingkas } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Segmented } from "@/components/ui/segmented"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import NotaDialog from "@/components/Nota"
import Konfirmasi from "@/components/Konfirmasi"

type Filter = "semua" | "belum" | "kirim"
const LABEL = { lunas: "Lunas", dp: "Belum lunas", belum: "Belum bayar" } as const
const WARNA = { lunas: "success", dp: "warning", belum: "destructive" } as const

export default function Pesanan() {
  const [sales, setSales] = useState<SaleRingkas[]>([])
  const [cust, setCust] = useState<Record<number, Customer>>({})
  const [filter, setFilter] = useState<Filter>("semua")
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState("")
  const [detailId, setDetailId] = useState<number | null>(null)
  const [notaId, setNotaId] = useState<number | null>(null)

  const muat = useCallback(async () => {
    const [s, c] = await Promise.all([
      supabase.from("fl_sales_ringkas").select("*").order("tanggal", { ascending: false }).order("id", { ascending: false }).limit(200),
      supabase.from("fl_customers").select("*"),
    ])
    if (s.error) setErr(s.error.message)
    setSales((s.data as SaleRingkas[]) || [])
    setCust(Object.fromEntries(((c.data as Customer[]) || []).map((x) => [x.id, x])))
    setLoading(false)
  }, [])

  useEffect(() => { muat() }, [muat])

  const daftar = useMemo(() => {
    let r = sales
    if (filter === "belum") r = r.filter((s) => Number(s.sisa) > 0)
    if (filter === "kirim") {
      r = r.filter((s) => s.tgl_kirim && s.tgl_kirim >= hariIni()).sort((a, b) => (a.tgl_kirim! < b.tgl_kirim! ? -1 : 1))
    }
    return r
  }, [sales, filter])

  return (
    <div className="grid grid-cols-1 gap-3">
      <div className="grid grid-cols-3 gap-2">
        <Button size="sm" variant={filter === "semua" ? "default" : "outline"} onClick={() => setFilter("semua")}>Semua</Button>
        <Button size="sm" variant={filter === "belum" ? "default" : "outline"} onClick={() => setFilter("belum")}>Belum lunas</Button>
        <Button size="sm" variant={filter === "kirim" ? "default" : "outline"} onClick={() => setFilter("kirim")}>Akan datang</Button>
      </div>

      {err && <p className="text-sm text-destructive">{err}</p>}
      {loading ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Memuat...</p>
      ) : daftar.length === 0 ? (
        <Card><CardContent className="py-6 text-center text-sm text-muted-foreground">Tidak ada pesanan.</CardContent></Card>
      ) : (
        daftar.map((s) => {
          const st = statusBayar(s)
          return (
            <button key={s.id} onClick={() => setDetailId(s.id)} className="rounded-xl border bg-card p-3 text-left shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate font-semibold">{(s.customer_id && cust[s.customer_id]?.nama) || "Tanpa nama"}</div>
                  <div className="text-xs text-muted-foreground">{s.no_nota} · {tglId(s.tanggal)}</div>
                </div>
                <Badge variant={WARNA[st]}>{LABEL[st]}</Badge>
              </div>
              <div className="mt-2 flex items-end justify-between text-sm">
                <div className="text-xs text-muted-foreground">
                  {s.metode === "kirim" ? "Kirim" : "Ambil"} {s.tgl_kirim ? tglId(s.tgl_kirim) : ""}
                </div>
                <div className="text-right">
                  <div className="font-bold">{rp(s.total)}</div>
                  {Number(s.sisa) > 0 && <div className="text-xs text-destructive">Sisa {rp(s.sisa)}</div>}
                </div>
              </div>
            </button>
          )
        })
      )}

      <DetailDialog
        saleId={detailId}
        onClose={() => setDetailId(null)}
        onChanged={muat}
        onNota={(id) => setNotaId(id)}
      />
      <NotaDialog saleId={notaId} onClose={() => setNotaId(null)} />
    </div>
  )
}

function DetailDialog({ saleId, onClose, onChanged, onNota }: { saleId: number | null; onClose: () => void; onChanged: () => void; onNota: (id: number) => void }) {
  const [sale, setSale] = useState<SaleRingkas | null>(null)
  const [items, setItems] = useState<SaleItem[]>([])
  const [pays, setPays] = useState<Payment[]>([])
  const [jumlah, setJumlah] = useState("")
  const [metode, setMetode] = useState("tunai")
  const [err, setErr] = useState("")
  const [busy, setBusy] = useState(false)
  const [tanyaHapus, setTanyaHapus] = useState(false)

  const muat = useCallback(async () => {
    if (!saleId) return
    const [s, i, p] = await Promise.all([
      supabase.from("fl_sales_ringkas").select("*").eq("id", saleId).maybeSingle(),
      supabase.from("fl_sale_items").select("*").eq("sale_id", saleId).order("id"),
      supabase.from("fl_payments").select("*").eq("sale_id", saleId).order("id"),
    ])
    setSale((s.data as SaleRingkas) || null)
    setItems((i.data as SaleItem[]) || [])
    setPays((p.data as Payment[]) || [])
  }, [saleId])

  useEffect(() => {
    setSale(null); setJumlah(""); setErr("")
    muat()
  }, [muat])

  async function tambahBayar() {
    if (!sale) return
    const j = num(jumlah)
    if (j <= 0) return setErr("Isi jumlah pembayaran")
    if (j > Number(sale.sisa)) return setErr("Melebihi sisa tagihan (" + rp(sale.sisa) + ")")
    setBusy(true); setErr("")
    const jenis = j >= Number(sale.sisa) ? "pelunasan" : pays.length === 0 ? "dp" : "cicilan"
    const { error } = await supabase.from("fl_payments").insert({ sale_id: sale.id, tanggal: hariIni(), jumlah: j, metode, jenis })
    setBusy(false)
    if (error) return setErr(error.message)
    setJumlah("")
    await muat()
    onChanged()
  }

  async function hapus() {
    if (!sale) return
    setBusy(true)
    const { error } = await supabase.rpc("fl_hapus_penjualan", { p_id: sale.id })
    setBusy(false)
    if (error) return setErr(error.message)
    onChanged()
    onClose()
  }

  return (
    <Dialog open={!!saleId} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{sale?.no_nota || "Pesanan"}</DialogTitle>
          <DialogDescription>{sale ? `${tglId(sale.tanggal)} · ${sale.metode === "kirim" ? "Kirim" : "Ambil"} ${sale.tgl_kirim ? tglId(sale.tgl_kirim) : ""}` : "Memuat..."}</DialogDescription>
        </DialogHeader>
        {sale && (
          <div className="grid grid-cols-1 gap-3 text-sm">
            <div className="grid grid-cols-1 gap-1">
              {items.map((i) => (
                <div key={i.id} className="flex justify-between gap-2"><span>{i.nama} × {i.qty}</span><span>{rp(i.qty * i.harga)}</span></div>
              ))}
              {sale.ongkir > 0 && <div className="flex justify-between"><span>Ongkir</span><span>{rp(sale.ongkir)}</span></div>}
              <div className="flex justify-between border-t pt-1 font-bold"><span>Total</span><span>{rp(sale.total)}</span></div>
            </div>
            {sale.alamat_kirim && <div className="text-xs text-muted-foreground">Alamat: {sale.alamat_kirim}</div>}
            {sale.catatan && <div className="text-xs text-muted-foreground">Catatan: {sale.catatan}</div>}

            <div className="grid grid-cols-1 gap-1">
              <div className="font-semibold">Pembayaran</div>
              {pays.length === 0 && <div className="text-xs text-muted-foreground">Belum ada pembayaran.</div>}
              {pays.map((p) => (
                <div key={p.id} className="flex justify-between text-xs">
                  <span>{tglId(p.tanggal)} · {p.jenis.toUpperCase()} ({p.metode})</span><span>{rp(p.jumlah)}</span>
                </div>
              ))}
              <div className="flex justify-between font-semibold"><span>Sisa</span><span className={Number(sale.sisa) > 0 ? "text-destructive" : "text-success"}>{Number(sale.sisa) > 0 ? rp(sale.sisa) : "Lunas"}</span></div>
            </div>

            {Number(sale.sisa) > 0 && (
              <div className="grid grid-cols-1 gap-2">
                <Input type="number" inputMode="numeric" placeholder="Jumlah bayar" value={jumlah} onChange={(e) => setJumlah(e.target.value)} />
                <Segmented
                  value={metode}
                  onChange={setMetode}
                  options={[{ value: "tunai", label: "Tunai" }, { value: "transfer", label: "Transfer" }, { value: "qris", label: "QRIS" }]}
                />
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setJumlah(String(sale.sisa))}>Isi sisa</Button>
                  <Button className="flex-1" onClick={tambahBayar} disabled={busy}>Catat pembayaran</Button>
                </div>
              </div>
            )}
            {err && <p className="text-sm text-destructive">{err}</p>}
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" onClick={() => onNota(sale.id)}><FileText /> Nota</Button>
              <Button variant="destructive" onClick={() => setTanyaHapus(true)} disabled={busy}><Trash2 /> Hapus</Button>
            </div>
          </div>
        )}
        <Konfirmasi
          open={tanyaHapus}
          judul="Hapus pesanan ini?"
          deskripsi="Pesanan beserta pembayarannya akan dihapus dan tidak bisa dikembalikan."
          busy={busy}
          onOk={() => { setTanyaHapus(false); hapus() }}
          onClose={() => setTanyaHapus(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
