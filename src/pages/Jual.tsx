import { useEffect, useMemo, useState } from "react"
import { Minus, Plus, Search, Trash2 } from "lucide-react"
import { muatDetail } from "@/components/Nota"
import { supabase } from "@/lib/supabase"
import { hariIni, num, rp } from "@/lib/utils"
import { labelProduk, type Customer, type Produk } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { DatePicker } from "@/components/ui/date-picker"
import { Switch } from "@/components/ui/switch"

// produk_id negatif = item lama yang produknya sudah tidak ada di katalog
type Baris = { produk_id: number; nama: string; harga: number; qty: number }

export default function Jual({ onToast, editId = null, onSelesai }: { onToast: (m: string) => void; editId?: number | null; onSelesai?: () => void }) {
  const [produk, setProduk] = useState<Produk[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [cari, setCari] = useState("")
  const [keranjang, setKeranjang] = useState<Baris[]>([])
  const [nama, setNama] = useState("")
  const [hp, setHp] = useState("")
  const [noNota, setNoNota] = useState("")
  const [fokusNama, setFokusNama] = useState(false)
  const [tanggal, setTanggal] = useState(hariIni())
  const [lunas, setLunas] = useState(true)
  const [catatan, setCatatan] = useState("")
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")

  const muatCustomers = () =>
    supabase.from("fl_customers").select("*").order("nama").then(({ data }) => setCustomers((data as Customer[]) || []))

  useEffect(() => {
    supabase.from("fl_produk").select("*").eq("aktif", true).order("nama").order("warna_cello").then(({ data }) => setProduk((data as Produk[]) || []))
    muatCustomers()
  }, [])

  useEffect(() => {
    if (!editId) return
    muatDetail(editId).then((d) => {
      if (!d) return
      setKeranjang(d.items.map((i) => ({ produk_id: i.produk_id ?? -i.id, nama: i.nama, harga: Number(i.harga), qty: i.qty })))
      setNama(d.cust?.nama || "")
      setHp(d.cust?.hp || "")
      setTanggal(d.sale.tanggal)
      setCatatan(d.sale.catatan || "")
      setLunas(Number(d.sale.sisa) <= 0)
      setNoNota(d.sale.no_nota)
    })
  }, [editId])

  const tampil = useMemo(
    () => produk.filter((p) => (p.nama + " " + p.warna_cello).toLowerCase().includes(cari.toLowerCase())),
    [produk, cari]
  )
  const saran = useMemo(() => {
    const q = nama.trim().toLowerCase()
    if (!fokusNama || !q) return []
    return customers.filter((c) => c.nama.toLowerCase().includes(q) && c.nama.toLowerCase() !== q).slice(0, 4)
  }, [customers, nama, fokusNama])

  const total = keranjang.reduce((a, b) => a + b.qty * b.harga, 0)
  const jumlahItem = keranjang.reduce((a, b) => a + b.qty, 0)

  function tambah(p: Produk) {
    setKeranjang((k) => {
      if (k.some((x) => x.produk_id === p.id)) return k.map((x) => (x.produk_id === p.id ? { ...x, qty: x.qty + 1 } : x))
      return [...k, { produk_id: p.id, nama: labelProduk(p), harga: Number(p.harga), qty: 1 }]
    })
  }
  function ubahHarga(id: number, v: string) {
    setKeranjang((k) => k.map((x) => (x.produk_id === id ? { ...x, harga: num(v) } : x)))
  }
  function ubahQty(id: number, d: number) {
    setKeranjang((k) => k.map((x) => (x.produk_id === id ? { ...x, qty: x.qty + d } : x)).filter((x) => x.qty > 0))
  }

  async function simpan() {
    setErr("")
    if (!keranjang.length) return setErr("Pilih produk dulu")
    setBusy(true)
    const n = nama.trim()
    const cust = n ? customers.find((c) => c.nama.toLowerCase() === n.toLowerCase()) : undefined
    const payload = {
      tanggal,
      customer_id: cust ? cust.id : null,
      customer: n ? { nama: n, hp: hp.trim() } : null,
      lunas,
      catatan: catatan.trim(),
      items: keranjang.map((k) => ({ produk_id: k.produk_id > 0 ? k.produk_id : null, nama: k.nama, qty: k.qty, harga: k.harga })),
      bayar: { jumlah: lunas ? total : 0, metode: "tunai" },
    }
    const { error } = editId
      ? await supabase.rpc("fl_ubah_penjualan", { p_id: editId, p: payload })
      : await supabase.rpc("fl_buat_penjualan", { p: payload })
    setBusy(false)
    if (error) return setErr("Gagal menyimpan: " + error.message)
    if (editId) {
      onToast("Perubahan tersimpan")
      onSelesai?.()
      return
    }
    setKeranjang([])
    setNama("")
    setHp("")
    setCatatan("")
    setLunas(true)
    setTanggal(hariIni())
    onToast("Penjualan tersimpan")
    muatCustomers()
  }

  return (
    <div className="grid grid-cols-1 gap-3">
      {editId && (
        <Card>
          <CardContent className="flex items-center justify-between gap-2 pt-4">
            <div className="min-w-0">
              <div className="font-semibold">Ubah penjualan</div>
              <div className="truncate text-xs text-muted-foreground">{noNota}</div>
            </div>
            <Button size="sm" variant="outline" onClick={onSelesai}>Batal</Button>
          </CardContent>
        </Card>
      )}
      {produk.length > 8 && (
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Cari bunga..." value={cari} onChange={(e) => setCari(e.target.value)} />
        </div>
      )}

      {produk.length === 0 ? (
        <Card><CardContent className="py-6 text-center text-sm text-muted-foreground">Katalog masih kosong. Isi dulu di tab Katalog.</CardContent></Card>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {tampil.map((p) => {
            const qty = keranjang.find((k) => k.produk_id === p.id)?.qty || 0
            return (
              <button
                key={p.id}
                onClick={() => tambah(p)}
                data-slot="tile"
                data-selected={qty > 0}
                className={"relative rounded-xl border bg-card p-3 text-left shadow-sm active:scale-[0.98] " + (qty > 0 ? "border-primary ring-1 ring-primary" : "")}
              >
                <div className="line-clamp-2 text-sm font-medium">{p.nama}</div>
                {p.warna_cello && <div className="text-xs text-muted-foreground">Cello {p.warna_cello}</div>}
                <div className="mt-1 text-sm font-semibold text-primary">{rp(p.harga)}</div>
                {qty > 0 && (
                  <span className="absolute right-2 top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1 text-xs font-bold text-primary-foreground">{qty}</span>
                )}
              </button>
            )
          })}
        </div>
      )}

      {keranjang.length > 0 && (
        <Card>
          <CardContent className="grid grid-cols-1 gap-2 pt-4">
            {keranjang.map((k) => (
              <div key={k.produk_id} className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                  <div className="line-clamp-2 text-sm font-medium">{k.nama}</div>
                  <div className="mt-1 flex items-center gap-2">
                    <Input
                      className="h-8 w-28 px-2 text-sm"
                      type="number"
                      inputMode="numeric"
                      value={String(k.harga)}
                      onChange={(e) => ubahHarga(k.produk_id, e.target.value)}
                      aria-label="Harga satuan"
                    />
                    <span className="truncate text-xs text-muted-foreground">= {rp(k.qty * k.harga)}</span>
                  </div>
                </div>
                <Button variant="outline" size="icon" onClick={() => ubahQty(k.produk_id, -1)} aria-label="Kurangi">{k.qty === 1 ? <Trash2 /> : <Minus />}</Button>
                <span className="w-6 text-center text-sm font-semibold">{k.qty}</span>
                <Button variant="outline" size="icon" onClick={() => ubahQty(k.produk_id, 1)} aria-label="Tambah"><Plus /></Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {keranjang.length > 0 && (
        <Card>
          <CardContent className="grid grid-cols-1 gap-3 pt-4">
            <div className="grid grid-cols-1 gap-2">
              <Input
                placeholder="Nama customer (opsional)"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                onFocus={() => setFokusNama(true)}
                onBlur={() => setTimeout(() => setFokusNama(false), 150)}
                autoComplete="off"
              />
              {saran.length > 0 && (
                <div data-slot="card" className="overflow-hidden rounded-md border bg-card shadow-sm">
                  {saran.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => { setNama(c.nama); setHp(c.hp || ""); setFokusNama(false) }}
                      className="block w-full truncate border-b px-3 py-2 text-left text-sm last:border-b-0 hover:bg-accent"
                    >
                      {c.nama}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {nama.trim() && (
              <Input placeholder="No. WhatsApp (opsional)" type="tel" inputMode="tel" value={hp} onChange={(e) => setHp(e.target.value)} />
            )}
            <DatePicker value={tanggal} onChange={(v) => setTanggal(v || hariIni())} />
            <Input placeholder="Catatan (opsional)" value={catatan} onChange={(e) => setCatatan(e.target.value)} />
            <Switch checked={lunas} onChange={setLunas} label={lunas ? "Sudah dibayar" : "Belum dibayar"} />
          </CardContent>
        </Card>
      )}

      <div data-slot="card" className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 rounded-xl border bg-card p-3 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-xs text-muted-foreground">{jumlahItem} item</div>
            <div className="truncate text-lg font-bold">{rp(total)}</div>
          </div>
          <Button size="lg" onClick={simpan} disabled={busy || !keranjang.length}>{busy ? "Menyimpan..." : editId ? "Simpan perubahan" : "Simpan"}</Button>
        </div>
        {err && <p className="mt-2 text-sm text-destructive">{err}</p>}
      </div>
    </div>
  )
}
