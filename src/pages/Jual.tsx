import { useEffect, useMemo, useState } from "react"
import { Minus, Plus, Search, Trash2 } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { hariIni, num, rp } from "@/lib/utils"
import type { Customer, Produk } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input, NativeSelect, Textarea } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import NotaDialog from "@/components/Nota"

type Baris = { key: string; produk_id: number | null; nama: string; harga: number; qty: number }

export default function Jual({ onSaved }: { onSaved: () => void }) {
  const [produk, setProduk] = useState<Produk[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [cari, setCari] = useState("")
  const [keranjang, setKeranjang] = useState<Baris[]>([])
  const [bebasNama, setBebasNama] = useState("")
  const [bebasHarga, setBebasHarga] = useState("")

  const [tanggal, setTanggal] = useState(hariIni())
  const [nama, setNama] = useState("")
  const [hp, setHp] = useState("")
  const [alamat, setAlamat] = useState("")
  const [metode, setMetode] = useState<"ambil" | "kirim">("ambil")
  const [tglKirim, setTglKirim] = useState("")
  const [alamatKirim, setAlamatKirim] = useState("")
  const [ongkir, setOngkir] = useState("")
  const [catatan, setCatatan] = useState("")
  const [bayar, setBayar] = useState("")
  const [metodeBayar, setMetodeBayar] = useState("tunai")

  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  const [notaId, setNotaId] = useState<number | null>(null)

  useEffect(() => {
    supabase.from("fl_produk").select("*").eq("aktif", true).order("nama").then(({ data }) => setProduk((data as Produk[]) || []))
    supabase.from("fl_customers").select("*").order("nama").then(({ data }) => setCustomers((data as Customer[]) || []))
  }, [])

  const tampil = useMemo(
    () => produk.filter((p) => (p.nama + " " + p.kategori).toLowerCase().includes(cari.toLowerCase())),
    [produk, cari]
  )
  const subtotal = keranjang.reduce((a, b) => a + b.qty * b.harga, 0)
  const total = subtotal + num(ongkir)
  const sisa = Math.max(total - num(bayar), 0)

  function tambah(p: Produk) {
    setKeranjang((k) => {
      const ada = k.find((x) => x.produk_id === p.id)
      if (ada) return k.map((x) => (x.produk_id === p.id ? { ...x, qty: x.qty + 1 } : x))
      return [...k, { key: "p" + p.id, produk_id: p.id, nama: p.nama, harga: Number(p.harga), qty: 1 }]
    })
  }
  function ubahQty(key: string, d: number) {
    setKeranjang((k) => k.map((x) => (x.key === key ? { ...x, qty: x.qty + d } : x)).filter((x) => x.qty > 0))
  }
  function tambahBebas() {
    if (!bebasNama.trim()) return
    setKeranjang((k) => [...k, { key: "b" + Date.now(), produk_id: null, nama: bebasNama.trim(), harga: num(bebasHarga), qty: 1 }])
    setBebasNama("")
    setBebasHarga("")
  }
  function pilihNama(v: string) {
    setNama(v)
    const c = customers.find((x) => x.nama.toLowerCase() === v.trim().toLowerCase())
    if (c) {
      setHp(c.hp)
      setAlamat(c.alamat)
      if (metode === "kirim" && !alamatKirim) setAlamatKirim(c.alamat)
    }
  }

  function reset() {
    setKeranjang([])
    setNama("")
    setHp("")
    setAlamat("")
    setMetode("ambil")
    setTglKirim("")
    setAlamatKirim("")
    setOngkir("")
    setCatatan("")
    setBayar("")
    setMetodeBayar("tunai")
    setTanggal(hariIni())
  }

  async function simpan() {
    setErr("")
    if (!keranjang.length) return setErr("Pilih minimal 1 produk")
    if (metode === "kirim" && !tglKirim) return setErr("Isi tanggal kirim")
    setBusy(true)
    const cust = customers.find((x) => x.nama.toLowerCase() === nama.trim().toLowerCase())
    const payload = {
      tanggal,
      customer_id: cust ? cust.id : null,
      customer: !cust && nama.trim() ? { nama: nama.trim(), hp: hp.trim(), alamat: alamat.trim() } : null,
      metode,
      tgl_kirim: tglKirim || null,
      alamat_kirim: metode === "kirim" ? alamatKirim : "",
      ongkir: metode === "kirim" ? num(ongkir) : 0,
      catatan,
      items: keranjang.map((k) => ({ produk_id: k.produk_id, nama: k.nama, qty: k.qty, harga: k.harga })),
      bayar: { jumlah: Math.min(num(bayar), total), metode: metodeBayar },
    }
    const { data, error } = await supabase.rpc("fl_buat_penjualan", { p: payload })
    setBusy(false)
    if (error) return setErr("Gagal menyimpan: " + error.message)
    reset()
    setNotaId(data as number)
    supabase.from("fl_customers").select("*").order("nama").then(({ data }) => setCustomers((data as Customer[]) || []))
  }

  return (
    <div className="grid grid-cols-1 gap-3">
      <div className="relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input className="pl-9" placeholder="Cari produk..." value={cari} onChange={(e) => setCari(e.target.value)} />
      </div>

      {produk.length === 0 ? (
        <Card><CardContent className="py-6 text-center text-sm text-muted-foreground">Belum ada produk. Tambahkan dulu di tab Stok.</CardContent></Card>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {tampil.map((p) => {
            const qty = keranjang.find((k) => k.produk_id === p.id)?.qty || 0
            return (
              <button key={p.id} onClick={() => tambah(p)} className="relative rounded-xl border bg-card p-3 text-left shadow-sm active:scale-[0.98]">
                <div className="line-clamp-2 text-sm font-medium">{p.nama}</div>
                <div className="mt-1 text-sm font-semibold text-primary">{rp(p.harga)}</div>
                {p.kategori && <div className="text-xs text-muted-foreground">{p.kategori}</div>}
                {qty > 0 && (
                  <span className="absolute right-2 top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1 text-xs font-bold text-primary-foreground">{qty}</span>
                )}
              </button>
            )
          })}
        </div>
      )}

      <Card>
        <CardContent className="grid grid-cols-1 gap-2 pt-4">
          <Label>Item di luar katalog</Label>
          <div className="grid grid-cols-[minmax(0,1fr)_6rem_auto] gap-2">
            <Input placeholder="Nama item" value={bebasNama} onChange={(e) => setBebasNama(e.target.value)} />
            <Input type="number" inputMode="numeric" placeholder="Harga" value={bebasHarga} onChange={(e) => setBebasHarga(e.target.value)} />
            <Button variant="secondary" size="icon" onClick={tambahBebas} aria-label="Tambah item"><Plus /></Button>
          </div>
        </CardContent>
      </Card>

      {keranjang.length > 0 && (
        <Card>
          <CardContent className="grid grid-cols-1 gap-2 pt-4">
            {keranjang.map((k) => (
              <div key={k.key} className="grid grid-cols-1 gap-1 border-b pb-2 last:border-b-0 last:pb-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="line-clamp-2 text-sm font-medium">{k.nama}</div>
                    <div className="text-xs text-muted-foreground">{rp(k.harga)}</div>
                  </div>
                  <span className="whitespace-nowrap text-sm font-semibold">{rp(k.qty * k.harga)}</span>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <Button variant="outline" size="icon" onClick={() => ubahQty(k.key, -1)} aria-label="Kurangi">{k.qty === 1 ? <Trash2 /> : <Minus />}</Button>
                  <span className="w-8 text-center text-sm font-semibold">{k.qty}</span>
                  <Button variant="outline" size="icon" onClick={() => ubahQty(k.key, 1)} aria-label="Tambah"><Plus /></Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="grid grid-cols-1 gap-3 pt-4">
          <div className="grid grid-cols-1 gap-1.5">
            <Label>Tanggal</Label>
            <Input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            <Label>Customer</Label>
            <Input list="daftar-customer" placeholder="Nama customer" value={nama} onChange={(e) => pilihNama(e.target.value)} />
            <datalist id="daftar-customer">{customers.map((c) => <option key={c.id} value={c.nama} />)}</datalist>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Input type="tel" inputMode="tel" placeholder="No. HP" value={hp} onChange={(e) => setHp(e.target.value)} />
            <Input placeholder="Alamat" value={alamat} onChange={(e) => setAlamat(e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button variant={metode === "ambil" ? "default" : "outline"} onClick={() => setMetode("ambil")}>Ambil di toko</Button>
            <Button variant={metode === "kirim" ? "default" : "outline"} onClick={() => setMetode("kirim")}>Kirim</Button>
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            <Label>{metode === "kirim" ? "Tanggal kirim" : "Tanggal ambil (opsional)"}</Label>
            <Input type="date" value={tglKirim} onChange={(e) => setTglKirim(e.target.value)} />
          </div>
          {metode === "kirim" && (
            <>
              <Textarea placeholder="Alamat pengiriman" rows={2} value={alamatKirim} onChange={(e) => setAlamatKirim(e.target.value)} />
              <Input type="number" inputMode="numeric" placeholder="Ongkir" value={ongkir} onChange={(e) => setOngkir(e.target.value)} />
            </>
          )}
          <Textarea placeholder="Catatan (kartu ucapan, warna, dll.)" rows={2} value={catatan} onChange={(e) => setCatatan(e.target.value)} />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="grid grid-cols-1 gap-3 pt-4">
          <div className="flex justify-between text-base font-bold"><span>Total</span><span>{rp(total)}</span></div>
          <div className="grid grid-cols-2 gap-2">
            <Input type="number" inputMode="numeric" placeholder="Dibayar (Rp)" value={bayar} onChange={(e) => setBayar(e.target.value)} />
            <NativeSelect value={metodeBayar} onChange={(e) => setMetodeBayar(e.target.value)}>
              <option value="tunai">Tunai</option>
              <option value="transfer">Transfer</option>
              <option value="qris">QRIS</option>
            </NativeSelect>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => setBayar(String(total))}>Lunas</Button>
            <Button variant="secondary" size="sm" onClick={() => setBayar(String(Math.round(total / 2)))}>DP 50%</Button>
          </div>
          {num(bayar) > 0 && <div className="text-sm text-muted-foreground">Sisa tagihan: {rp(sisa)}</div>}
          {err && <p className="text-sm text-destructive">{err}</p>}
          <Button size="lg" onClick={simpan} disabled={busy}>{busy ? "Menyimpan..." : "Simpan Penjualan"}</Button>
        </CardContent>
      </Card>

      <NotaDialog saleId={notaId} onClose={() => { setNotaId(null); onSaved() }} />
    </div>
  )
}
